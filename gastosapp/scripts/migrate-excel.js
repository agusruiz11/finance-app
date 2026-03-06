#!/usr/bin/env node
/**
 * migrate-excel.js
 * Migra datos históricos desde Gastos.xlsx a Supabase.
 *
 * Uso:
 *   node scripts/migrate-excel.js [ruta-al-archivo.xlsx]
 *   (por defecto busca Gastos.xlsx en la raíz del proyecto)
 */

import 'dotenv/config'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const XLSX = require('xlsx')
import { createClient } from '@supabase/supabase-js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')

// ─── Supabase ─────────────────────────────────────────────────────────────────
const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Lee el valor numérico de una celda de Excel.
 * Maneja: número directo, fecha serial, string con fórmula ("=234998/12").
 */
function cellValue(cell) {
  if (!cell) return null
  // Valor ya calculado por xlsx (lo habitual)
  if (cell.v !== undefined && cell.v !== null && cell.v !== '') return cell.v
  // Fórmula sin valor calculado — evaluar expresión aritmética simple
  if (cell.f) {
    const expr = cell.f.replace(/^=/, '').replace(/,/g, '.')
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function(`"use strict"; return (${expr})`)()
      if (typeof result === 'number' && isFinite(result)) return result
    } catch {
      // ignorar
    }
  }
  return null
}

/**
 * Convierte un valor de celda fecha a string YYYY-MM-DD.
 * xlsx con cellDates:true ya devuelve Date objects. Si no, puede ser serial.
 */
function cellDate(cell) {
  if (!cell) return null
  let v = cell.v
  if (!v) return null

  if (v instanceof Date) {
    return v.toISOString().split('T')[0]
  }
  // Número serial de Excel
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v)
    if (d) {
      const mm = String(d.m).padStart(2, '0')
      const dd = String(d.d).padStart(2, '0')
      return `${d.y}-${mm}-${dd}`
    }
  }
  // String fecha (ej: "15/03/2025" o "2025-03-15")
  if (typeof v === 'string') {
    const ddmmyyyy = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2].padStart(2, '0')}-${ddmmyyyy[1].padStart(2, '0')}`
    const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (iso) return v
  }
  return null
}

function cellStr(cell) {
  if (!cell) return null
  const v = cell.w ?? cell.v
  if (v === null || v === undefined) return null
  return String(v).trim() || null
}

function cellNum(cell) {
  if (!cell) return null
  const v = cellValue(cell)
  if (typeof v === 'number') return v
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(/[.$\s]/g, '').replace(',', '.'))
    return isNaN(n) ? null : n
  }
  return null
}

/** Intenta leer el valor numérico de una celda que puede ser fórmula string */
function resolveFormula(val) {
  if (val === null || val === undefined) return null
  if (typeof val === 'number') return val
  if (typeof val === 'string') {
    const cleaned = val.replace(/^=/, '').replace(/,/g, '.')
    try {
      // eslint-disable-next-line no-new-func
      const r = new Function(`"use strict"; return (${cleaned})`)()
      if (typeof r === 'number' && isFinite(r)) return r
    } catch {}
    const n = parseFloat(val.replace(/[^0-9.-]/g, ''))
    return isNaN(n) ? null : n
  }
  return null
}

// Filas que hay que ignorar en gastos diarios
const SKIP_DETALLE = new Set([
  'detalle', '-', 'total', 'ahorro', 'saldo', 'diferencia',
  'total mes', 'balance', 'resumen', 'ingresos', 'egresos',
])
function shouldSkipRow(detalle) {
  if (!detalle) return true
  const d = detalle.toLowerCase().trim()
  return SKIP_DETALLE.has(d) || d.startsWith('total') || d.startsWith('ahorro') || d === ''
}

/**
 * Matchea un detalle con la lista de etiquetas.
 * Prioriza el nombre más largo para evitar falsos positivos cortos.
 */
function matchEtiqueta(detalle, etiquetas) {
  if (!detalle) return null
  const d = detalle.toLowerCase()
  const sorted = [...etiquetas].sort((a, b) => b.nombre.length - a.nombre.length)
  return sorted.find(e => d.includes(e.nombre.toLowerCase()))?.id ?? null
}

/**
 * Extrae información de cuotas de un string de detalle.
 * "Nike 3/9" → { cuota_actual: 3, cuota_total: 9, detalleLimpio: "Nike" }
 */
function extractCuotas(detalle) {
  if (!detalle) return { cuota_actual: 1, cuota_total: 1, detalleLimpio: detalle }
  const match = detalle.match(/\b(\d{1,2})\/(\d{1,2})\b/)
  if (!match) return { cuota_actual: 1, cuota_total: 1, detalleLimpio: detalle.trim() }
  const cuota_actual = parseInt(match[1])
  const cuota_total = parseInt(match[2])
  const detalleLimpio = detalle.replace(match[0], '').replace(/\s{2,}/g, ' ').trim()
  return { cuota_actual, cuota_total, detalleLimpio }
}

// Mapeo de nombre de hoja → { mes, anio }
const HOJA_MES = {
  'enero':       { mes: 1,  anio: 2025 },
  'febrero':     { mes: 2,  anio: 2025 },
  'marzo':       { mes: 3,  anio: 2025 },
  'abril':       { mes: 4,  anio: 2025 },
  'mayo':        { mes: 5,  anio: 2025 },
  'junio':       { mes: 6,  anio: 2025 },
  'julio':       { mes: 7,  anio: 2025 },
  'agosto':      { mes: 8,  anio: 2025 },
  'septiembre':  { mes: 9,  anio: 2025 },
  'octubre':     { mes: 10, anio: 2025 },
  'noviembre':   { mes: 11, anio: 2025 },
  'diciembre':   { mes: 12, anio: 2025 },
  'enero 26':    { mes: 1,  anio: 2026 },
  'febrero 26':  { mes: 2,  anio: 2026 },
  'marzo 26':    { mes: 3,  anio: 2026 },
  'abril 26':    { mes: 4,  anio: 2026 },
  'mayo 26':     { mes: 5,  anio: 2026 },
  'junio 26':    { mes: 6,  anio: 2026 },
}

// ─── Inserción por lotes ───────────────────────────────────────────────────────
const BATCH = 100

async function insertBatch(table, rows, stats) {
  if (!rows.length) return
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH)
    const { error } = await supabase.from(table).insert(chunk)
    if (error) {
      console.error(`  ✗ Error insertando en ${table}: ${error.message}`)
      stats.errors++
    } else {
      stats.inserted += chunk.length
    }
  }
}

// ─── Migración de gastos diarios ──────────────────────────────────────────────
async function migrateGastosDiarios(wb, etiquetas, stats) {
  console.log('\n📅 Migrando gastos diarios (hojas 2025 y 2026)...')
  const rows = []
  const sinEtiqueta = []

  for (const sheetName of ['2025', '2026']) {
    const ws = wb.Sheets[sheetName]
    if (!ws) { console.log(`  ⚠ Hoja "${sheetName}" no encontrada, saltando.`); continue }

    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

    for (let r = 1; r <= range.e.r; r++) { // fila 0 = encabezado
      const cA = ws[XLSX.utils.encode_cell({ r, c: 0 })] // Fecha
      const cB = ws[XLSX.utils.encode_cell({ r, c: 1 })] // Detalle
      const cC = ws[XLSX.utils.encode_cell({ r, c: 2 })] // Billetera
      const cD = ws[XLSX.utils.encode_cell({ r, c: 3 })] // Monto
      const cE = ws[XLSX.utils.encode_cell({ r, c: 4 })] // Aclaración

      const detalle = cellStr(cB)
      if (!detalle || shouldSkipRow(detalle)) continue

      const fecha = cellDate(cA)
      if (!fecha) continue // sin fecha válida, saltar

      const monto = cellNum(cD)
      if (monto === null) continue

      const billetera = cellStr(cC) || 'mercadopago'
      const aclaracion = cellStr(cE)

      const etiqueta_id = matchEtiqueta(detalle, etiquetas)
      if (!etiqueta_id) sinEtiqueta.push({ hoja: sheetName, detalle, monto, billetera })

      rows.push({
        fecha,
        detalle,
        monto,
        billetera: billetera.toLowerCase().replace(/\s+/g, '_'),
        etiqueta_id,
        aclaracion: aclaracion || null,
      })
    }
  }

  console.log(`  → ${rows.length} filas a insertar`)
  await insertBatch('gastos_diarios', rows, stats)
  console.log(`  ✓ Insertados: ${stats.inserted}`)

  if (sinEtiqueta.length) {
    console.log(`\n  ⚠ Sin etiqueta (${sinEtiqueta.length} registros):`)
    for (const r of sinEtiqueta.slice(0, 30)) {
      console.log(`    · [${r.hoja}] "${r.detalle}" — ${r.monto} — ${r.billetera}`)
    }
    if (sinEtiqueta.length > 30) console.log(`    ... y ${sinEtiqueta.length - 30} más`)
  }
}

// ─── Migración de gastos de tarjeta ───────────────────────────────────────────
async function migrateGastosTarjeta(wb, etiquetas, stats) {
  console.log('\n💳 Migrando gastos de tarjeta...')
  const rows = []
  const sinEtiqueta = []

  const TARJETAS_COLS = [
    { tarjeta: 'visa_santander',  cFecha: 0, cDetalle: 1, cMonto: 2 },
    { tarjeta: 'mastercard_bbva', cFecha: 3, cDetalle: 4, cMonto: 5 },
    { tarjeta: 'visa_bbva',       cFecha: 6, cDetalle: 7, cMonto: 8 },
    { tarjeta: 'amex',            cFecha: 9, cDetalle: 10, cMonto: 11 },
  ]

  const hojasTarjeta = Object.keys(HOJA_MES)

  for (const nombreHoja of wb.SheetNames) {
    const key = nombreHoja.toLowerCase().trim()
    const mesAnio = HOJA_MES[key]
    if (!mesAnio) continue // no es una hoja de tarjeta

    const ws = wb.Sheets[nombreHoja]
    if (!ws) continue

    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

    for (const tc of TARJETAS_COLS) {
      for (let r = 1; r <= range.e.r; r++) { // empezar desde fila 1 (index), omitir encabezado
        const cFecha   = ws[XLSX.utils.encode_cell({ r, c: tc.cFecha })]
        const cDetalle = ws[XLSX.utils.encode_cell({ r, c: tc.cDetalle })]
        const cMonto   = ws[XLSX.utils.encode_cell({ r, c: tc.cMonto })]

        const detalleRaw = cellStr(cDetalle)
        if (!detalleRaw) continue
        const dl = detalleRaw.toLowerCase().trim()
        // Fila de total / encabezado → parar para esta tarjeta (break)
        if (dl === 'total' || dl === 'detalle' || dl.startsWith('total')) break

        const monto_total_raw = cellNum(cMonto)
        if (monto_total_raw === null) continue

        // El monto en la hoja es el de la cuota; calcular el total desde cuotas
        const { cuota_actual, cuota_total, detalleLimpio } = extractCuotas(detalleRaw)
        const monto_cuota = monto_total_raw
        const monto_total = monto_cuota * cuota_total

        const fecha = cellDate(cFecha) || `${mesAnio.anio}-${String(mesAnio.mes).padStart(2, '0')}-01`
        const etiqueta_id = matchEtiqueta(detalleLimpio, etiquetas)
        if (!etiqueta_id) sinEtiqueta.push({ hoja: nombreHoja, detalle: detalleLimpio })

        // grupo_cuotas: misma compra = mismo detalle limpio + fecha + tarjeta
        // Para historico, cada fila es independiente → generar UUID por fila
        rows.push({
          fecha,
          detalle: detalleLimpio,
          monto_cuota,
          monto_total,
          tarjeta: tc.tarjeta,
          cuota_actual,
          cuota_total,
          etiqueta_id,
          mes_cobro: mesAnio.mes,
          anio_cobro: mesAnio.anio,
          grupo_cuotas: crypto.randomUUID(),
        })
      }
    }
  }

  console.log(`  → ${rows.length} filas a insertar`)
  await insertBatch('gastos_tarjeta', rows, stats)
  console.log(`  ✓ Insertados: ${stats.inserted}`)

  if (sinEtiqueta.length) {
    const uniq = [...new Set(sinEtiqueta.map(r => r.detalle))]
    console.log(`\n  ⚠ Sin etiqueta en tarjetas (${uniq.length} detalles únicos):`)
    for (const d of uniq.slice(0, 20)) console.log(`    · "${d}"`)
    if (uniq.length > 20) console.log(`    ... y ${uniq.length - 20} más`)
  }
}

// ─── Migración de movimientos USD ─────────────────────────────────────────────
async function migrateMovimientosUSD(wb, stats) {
  console.log('\n💵 Migrando movimientos USD (hojas 2025 y 2026)...')
  const rows = []

  // Columnas: J=9, K=10, L=11, M=12, N=13
  const COL = { fecha: 9, detalle: 10, billetera: 11, monto: 12, tipo: 13 }

  for (const sheetName of ['2025', '2026']) {
    const ws = wb.Sheets[sheetName]
    if (!ws) continue
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

    for (let r = 1; r <= range.e.r; r++) {
      const cFecha    = ws[XLSX.utils.encode_cell({ r, c: COL.fecha })]
      const cDetalle  = ws[XLSX.utils.encode_cell({ r, c: COL.detalle })]
      const cBilleter = ws[XLSX.utils.encode_cell({ r, c: COL.billetera })]
      const cMonto    = ws[XLSX.utils.encode_cell({ r, c: COL.monto })]
      const cTipo     = ws[XLSX.utils.encode_cell({ r, c: COL.tipo })]

      const detalle = cellStr(cDetalle)
      if (!detalle) continue
      const dl = detalle.toLowerCase().trim()
      if (shouldSkipRow(dl)) continue
      if (dl === 'diferencia' || dl.includes('diferencia')) continue

      const fecha = cellDate(cFecha)
      if (!fecha) continue

      const monto = cellNum(cMonto)
      if (monto === null) continue

      const billetera = (cellStr(cBilleter) || 'binance').toLowerCase()
      const tipo_moneda_raw = (cellStr(cTipo) || 'USD').toUpperCase()
      const tipo_moneda = ['USD', 'USDT', 'USDC'].includes(tipo_moneda_raw) ? tipo_moneda_raw : 'USD'

      rows.push({ fecha, detalle, monto, billetera, tipo_moneda })
    }
  }

  console.log(`  → ${rows.length} filas a insertar`)
  await insertBatch('movimientos_usd', rows, stats)
  console.log(`  ✓ Insertados: ${stats.inserted}`)
}

// ─── Migración de crypto portfolio ────────────────────────────────────────────
async function migrateCryptoPortfolio(wb, stats) {
  console.log('\n🪙 Migrando crypto portfolio (hoja 2026)...')
  const rows = []

  // Columnas T=19, U=20
  const COL = { asset: 19, cantidad: 20 }

  const ws = wb.Sheets['2026']
  if (!ws) { console.log('  ⚠ Hoja "2026" no encontrada'); return }

  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

  for (let r = 1; r <= range.e.r; r++) {
    const cAsset    = ws[XLSX.utils.encode_cell({ r, c: COL.asset })]
    const cCantidad = ws[XLSX.utils.encode_cell({ r, c: COL.cantidad })]

    const asset = cellStr(cAsset)
    if (!asset || shouldSkipRow(asset)) continue
    const assetUp = asset.toUpperCase()

    const cantidadRaw = cellValue(cCantidad)
    const cantidad = resolveFormula(cantidadRaw)
    if (cantidad === null || cantidad === 0) continue

    rows.push({ asset: assetUp, cantidad, billetera: 'binance' })
  }

  console.log(`  → ${rows.length} assets a insertar`)
  for (const r of rows) {
    const { error } = await supabase
      .from('crypto_portfolio')
      .upsert(r, { onConflict: 'asset,billetera' })
    if (error) {
      console.error(`    ✗ Error: ${r.asset} — ${error.message}`)
      stats.errors++
    } else {
      stats.inserted++
    }
  }
  console.log(`  ✓ Insertados/actualizados: ${rows.length}`)
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  const xlsxPath = process.argv[2] || resolve(ROOT, 'Gastos.xlsx')
  console.log(`\n🚀 GastosApp — Migración desde: ${xlsxPath}\n`)

  // Verificar que el archivo existe
  try { readFileSync(xlsxPath) } catch {
    console.error(`❌ No se encontró el archivo: ${xlsxPath}`)
    console.error('   Colocá Gastos.xlsx en la raíz del proyecto o pasá la ruta como argumento.')
    process.exit(1)
  }

  // Leer el workbook
  const wb = XLSX.readFile(xlsxPath, {
    cellDates: true,
    cellFormula: true,
    cellNF: true,
    raw: false,
  })
  console.log(`📂 Hojas disponibles: ${wb.SheetNames.join(', ')}`)

  // Cargar etiquetas de Supabase para matching
  const { data: etiquetas, error: etError } = await supabase
    .from('etiquetas')
    .select('id, nombre')
  if (etError) {
    console.error('❌ Error al cargar etiquetas de Supabase:', etError.message)
    process.exit(1)
  }
  console.log(`\n🏷  Etiquetas cargadas: ${etiquetas.length}`)

  // ── Confirmar antes de migrar ─────────────────────────────────────────────
  console.log('\n⚠️  ATENCIÓN: Este script insertará datos en la base de datos.')
  console.log('   Si ya existían migraciones previas, se generarán duplicados.')
  console.log('   Para continuar, esperá 3 segundos...')
  await new Promise(r => setTimeout(r, 3000))

  // ── Ejecutar migraciones ──────────────────────────────────────────────────
  const statsTotal = { inserted: 0, errors: 0 }

  const statsDiarios = { inserted: 0, errors: 0 }
  await migrateGastosDiarios(wb, etiquetas, statsDiarios)

  const statsTarjeta = { inserted: 0, errors: 0 }
  await migrateGastosTarjeta(wb, etiquetas, statsTarjeta)

  const statsUSD = { inserted: 0, errors: 0 }
  await migrateMovimientosUSD(wb, statsUSD)

  const statsCrypto = { inserted: 0, errors: 0 }
  await migrateCryptoPortfolio(wb, statsCrypto)

  // ── Resumen ───────────────────────────────────────────────────────────────
  console.log('\n' + '═'.repeat(50))
  console.log('📊 RESUMEN DE MIGRACIÓN')
  console.log('═'.repeat(50))
  console.log(`  gastos_diarios    → ${statsDiarios.inserted} insertados, ${statsDiarios.errors} errores`)
  console.log(`  gastos_tarjeta    → ${statsTarjeta.inserted} insertados, ${statsTarjeta.errors} errores`)
  console.log(`  movimientos_usd   → ${statsUSD.inserted} insertados, ${statsUSD.errors} errores`)
  console.log(`  crypto_portfolio  → ${statsCrypto.inserted} insertados, ${statsCrypto.errors} errores`)
  const totalIns = statsDiarios.inserted + statsTarjeta.inserted + statsUSD.inserted + statsCrypto.inserted
  const totalErr = statsDiarios.errors + statsTarjeta.errors + statsUSD.errors + statsCrypto.errors
  console.log('─'.repeat(50))
  console.log(`  TOTAL             → ${totalIns} insertados, ${totalErr} errores`)
  console.log('═'.repeat(50))

  if (totalErr > 0) {
    console.log('\n⚠️  Hubo errores. Revisá los logs arriba para más detalles.')
  } else {
    console.log('\n✅ Migración completada sin errores.')
  }
}

main().catch(err => {
  console.error('\n❌ Error fatal:', err)
  process.exit(1)
})
