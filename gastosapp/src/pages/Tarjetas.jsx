import { useState, useMemo } from 'react'
import { CreditCard, ChevronLeft, ChevronRight, Plus, Trash2, Layers } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../components/shared/Modal'
import EtiquetaBadge from '../components/shared/EtiquetaBadge'
import { SkeletonCard } from '../components/shared/Skeleton'
import { useTarjetasConfig, useGastosTarjeta } from '../hooks/useTarjetas'
import { useEtiquetas } from '../hooks/useEtiquetas'
import { formatARS, formatDateShort, MESES } from '../lib/utils'
import { supabase } from '../lib/supabaseClient'

function MonthSelector({ mes, anio, onChange }) {
  const prev = () => mes === 1 ? onChange(12, anio - 1) : onChange(mes - 1, anio)
  const next = () => mes === 12 ? onChange(1, anio + 1) : onChange(mes + 1, anio)
  return (
    <div className="flex items-center gap-2">
      <button onClick={prev} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"><ChevronLeft size={16} /></button>
      <span className="font-semibold">{MESES[mes - 1]} {anio}</span>
      <button onClick={next} className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"><ChevronRight size={16} /></button>
    </div>
  )
}

function GastoTarjetaForm({ tarjeta, etiquetas, onSave, onClose }) {
  const [form, setForm] = useState({
    detalle: '', monto_total: '', cuotas: 1, etiqueta_id: '', fecha: new Date().toISOString().split('T')[0],
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSave = async () => {
    if (!form.detalle || !form.monto_total) return
    setSaving(true)
    await onSave({
      fecha: form.fecha,
      detalle: form.detalle,
      monto_cuota: parseFloat(form.monto_total) / parseInt(form.cuotas),
      monto_total: parseFloat(form.monto_total),
      tarjeta: tarjeta.nombre,
      etiqueta_id: form.etiqueta_id || null,
    }, parseInt(form.cuotas))
    setSaving(false)
    onClose()
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Detalle</label>
        <input value={form.detalle} onChange={e => set('detalle', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Ej: TV Samsung" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Monto total</label>
          <input type="number" value={form.monto_total} onChange={e => set('monto_total', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="0" />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Cuotas</label>
          <input type="number" min={1} max={48} value={form.cuotas} onChange={e => set('cuotas', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>
      {form.monto_total && form.cuotas > 1 && (
        <p className="text-xs text-indigo-600 dark:text-indigo-400">
          {form.cuotas} cuotas de {formatARS(parseFloat(form.monto_total) / parseInt(form.cuotas))}
        </p>
      )}
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Fecha de compra</label>
        <input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Etiqueta</label>
        <select value={form.etiqueta_id} onChange={e => set('etiqueta_id', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">Sin etiqueta</option>
          {etiquetas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">Cancelar</button>
        <button onClick={handleSave} disabled={saving} className="flex-1 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors">
          {saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}

function TarjetaCard({ tarjeta, gastos, etiquetas, mes, anio, onGastoAdded, onGastoDeleted }) {
  const [showForm, setShowForm] = useState(false)
  const [showAll, setShowAll] = useState(null)
  const { createGastosTarjeta } = useGastosTarjeta(mes, anio)

  const gastosTarjeta = gastos.filter(g => g.tarjeta === tarjeta.nombre)
  const total = gastosTarjeta.reduce((s, g) => s + g.monto_cuota, 0)

  const cierreDate = () => {
    const d = new Date(anio, mes - 1, tarjeta.fecha_cierre)
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  }
  const vencDate = () => {
    let m = mes, a = anio
    if (tarjeta.fecha_vencimiento < tarjeta.fecha_cierre) { m++; if (m > 12) { m = 1; a++ } }
    const d = new Date(a, m - 1, tarjeta.fecha_vencimiento)
    return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  }

  const handleSave = async (payload, cuotas) => {
    const { error } = await createGastosTarjeta(payload, cuotas)
    if (!error) { toast.success('Cargado a tarjeta'); onGastoAdded?.() }
    else toast.error('Error al guardar')
    setShowForm(false)
  }

  const handleDelete = async (g) => {
    const { error } = await supabase.from('gastos_tarjeta').delete().eq('grupo_cuotas', g.grupo_cuotas)
    if (!error) { toast.success('Eliminado'); onGastoDeleted?.() }
    else toast.error('Error')
  }

  const gruposVistos = new Set()
  const gastosPrimeras = gastosTarjeta.filter(g => {
    if (gruposVistos.has(g.grupo_cuotas)) return false
    gruposVistos.add(g.grupo_cuotas)
    return true
  })

  return (
    <div className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
      {/* Header */}
      <div className="p-4" style={{ backgroundColor: tarjeta.bg_color, color: tarjeta.font_color }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard size={20} />
            <span className="font-bold text-base">{tarjeta.label}</span>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold">{formatARS(total)}</div>
          </div>
        </div>
        <div className="flex gap-4 mt-2 text-xs opacity-80">
          <span>Cierre: {cierreDate()}</span>
          <span>Vence: {vencDate()}</span>
        </div>
      </div>

      {/* Gastos */}
      <div className="bg-white dark:bg-neutral-900">
        {gastosPrimeras.length === 0 ? (
          <p className="px-4 py-3 text-sm text-neutral-400">Sin gastos este período</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {gastosPrimeras.map(g => (
              <div key={g.id} className="flex items-center gap-2 px-4 py-2.5">
                {g.etiquetas && <EtiquetaBadge etiqueta={g.etiquetas} size="sm" />}
                <span className="flex-1 text-sm text-neutral-700 dark:text-neutral-300 truncate">{g.detalle}</span>
                {g.cuota_total > 1 && (
                  <span className="text-xs bg-neutral-100 dark:bg-neutral-800 text-neutral-500 px-1.5 py-0.5 rounded-full">
                    {g.cuota_actual}/{g.cuota_total}
                  </span>
                )}
                <span className="text-sm font-semibold text-red-500 tabular-nums">{formatARS(g.monto_cuota)}</span>
                <button onClick={() => handleDelete(g)} className="p-1 text-neutral-300 hover:text-red-500 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 border-t border-neutral-100 dark:border-neutral-800">
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors"
          >
            <Plus size={14} />
            Agregar gasto
          </button>
        </div>
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title={`Gasto en ${tarjeta.label}`}>
        <GastoTarjetaForm tarjeta={tarjeta} etiquetas={etiquetas} onSave={handleSave} onClose={() => setShowForm(false)} />
      </Modal>
    </div>
  )
}

export default function Tarjetas() {
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())
  const { tarjetas, loading: loadingTarjetas } = useTarjetasConfig()
  const { gastos, loading: loadingGastos, fetchGastos } = useGastosTarjeta(mes, anio)
  const { etiquetas } = useEtiquetas()

  const totalGeneral = gastos.reduce((s, g) => s + g.monto_cuota, 0)

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Tarjetas</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => mes === 1 ? (setMes(12), setAnio(anio - 1)) : setMes(mes - 1)} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <ChevronLeft size={18} className="text-neutral-600 dark:text-neutral-400" />
          </button>
          <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 min-w-[120px] text-center">{MESES[mes - 1]} {anio}</span>
          <button onClick={() => mes === 12 ? (setMes(1), setAnio(anio + 1)) : setMes(mes + 1)} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
            <ChevronRight size={18} className="text-neutral-600 dark:text-neutral-400" />
          </button>
        </div>
      </div>

      {/* Total general */}
      {!loadingGastos && gastos.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800">
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-1">Total todas las tarjetas</p>
          <p className="text-2xl font-bold text-red-500">{formatARS(totalGeneral)}</p>
          <div className="mt-3 space-y-1.5">
            {tarjetas.map(t => {
              const subtotal = gastos.filter(g => g.tarjeta === t.nombre).reduce((s, g) => s + g.monto_cuota, 0)
              if (!subtotal) return null
              return (
                <div key={t.id} className="flex justify-between text-sm">
                  <span className="text-neutral-600 dark:text-neutral-400">{t.label}</span>
                  <span className="font-medium text-red-500">{formatARS(subtotal)}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Cards por tarjeta */}
      {loadingTarjetas ? (
        <div className="space-y-4">{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : (
        <div className="space-y-4">
          {tarjetas.map(t => (
            <TarjetaCard
              key={t.id}
              tarjeta={t}
              gastos={gastos}
              etiquetas={etiquetas}
              mes={mes}
              anio={anio}
              onGastoAdded={fetchGastos}
              onGastoDeleted={fetchGastos}
            />
          ))}
        </div>
      )}
    </div>
  )
}
