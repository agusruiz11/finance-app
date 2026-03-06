// Formato número argentino
export function formatARS(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  }).format(amount)
}

export function formatUSD(amount) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount)
}

// Formato fecha legible
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'long' })
}

export function formatDateShort(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

export function today() {
  return new Date().toISOString().split('T')[0]
}

export const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
]

// Billeteras aliases para el parser
export const WALLET_ALIASES = {
  mp: 'mercadopago',
  meli: 'mercadopago',
  mercadopago: 'mercadopago',
  san: 'santander',
  santander: 'santander',
  cash: 'cash_ars',
  efectivo: 'cash_ars',
  cash_ars: 'cash_ars',
  lem: 'lemon',
  lemon: 'lemon',
  bin: 'binance',
  binance: 'binance',
  hsbc: 'hsbc',
  munn: 'munn',
  nube: 'nube',
  paypal: 'paypal',
  prex: 'prex',
  belo: 'belo',
  astropay: 'astropay',
  metamask: 'metamask',
}

export const WALLET_LABELS = {
  mercadopago: 'MercadoPago',
  santander: 'Santander',
  cash_ars: 'Cash ARS',
  lemon: 'Lemon',
  binance: 'Binance',
  hsbc: 'HSBC',
  munn: 'munn',
  nube: 'Nube',
  paypal: 'PayPal',
  prex: 'Prex',
  belo: 'belo',
  astropay: 'Astropay',
  metamask: 'MetaMask',
}

export const TARJETA_ALIASES = {
  visa_santander: 'visa_santander',
  visa_bbva: 'visa_bbva',
  mastercard_bbva: 'mastercard_bbva',
  amex: 'amex',
}

// Fuzzy match simple para etiquetas
export function fuzzyMatch(str, query) {
  const s = str.toLowerCase()
  const q = query.toLowerCase()
  if (s.includes(q)) return true
  let si = 0, qi = 0
  while (si < s.length && qi < q.length) {
    if (s[si] === q[qi]) qi++
    si++
  }
  return qi === q.length
}

// Parser de entrada rápida
export function parseQuickEntry(input, etiquetas) {
  const raw = input.trim()
  if (!raw) return null

  // Detectar modo USD: contiene "usd" como token
  const tokens = raw.toLowerCase().split(/\s+/)
  const isUSD = tokens.includes('usd')

  // Detectar modo tarjeta: tiene formato N/N
  const cuotaMatch = raw.match(/\b(\d+)\/(\d+)\b/)

  if (isUSD) {
    return parseUSDEntry(raw, etiquetas)
  }
  if (cuotaMatch) {
    return parseTarjetaEntry(raw, etiquetas, cuotaMatch)
  }
  return parseDiarioEntry(raw, etiquetas)
}

function extractAmount(tokens) {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].replace(/[+$]/g, '')
    const n = parseFloat(t.replace(',', '.'))
    if (!isNaN(n) && n > 0) {
      const isIngreso = tokens[i].startsWith('+')
      return { amount: n, isIngreso, index: i }
    }
  }
  return null
}

function findEtiqueta(tokens, etiquetas, excludeIndexes) {
  const filtered = tokens.filter((_, i) => !excludeIndexes.includes(i))
  const text = filtered.join(' ')

  let best = null
  let bestScore = 0

  for (const et of etiquetas) {
    const name = et.nombre.toLowerCase()
    const score = computeMatchScore(text, name)
    if (score > bestScore) {
      bestScore = score
      best = et
    }
  }
  return bestScore > 0 ? best : null
}

function computeMatchScore(text, target) {
  const t = text.toLowerCase()
  if (t.includes(target)) return 100
  if (target.includes(t.split(' ')[0])) return 50
  const words = t.split(' ')
  for (const w of words) {
    if (w.length > 2 && target.includes(w)) return 30
  }
  return 0
}

function findWallet(tokens, excludeIndexes) {
  for (let i = 0; i < tokens.length; i++) {
    if (excludeIndexes.includes(i)) continue
    const alias = WALLET_ALIASES[tokens[i].toLowerCase()]
    if (alias) return { wallet: alias, index: i }
  }
  return { wallet: 'mercadopago', index: -1 }
}

function parseDiarioEntry(raw, etiquetas) {
  const tokens = raw.split(/\s+/)
  const amountResult = extractAmount(tokens)
  if (!amountResult) return null

  const { amount, isIngreso, index: amountIdx } = amountResult
  const monto = isIngreso ? amount : -amount

  const walletResult = findWallet(tokens, [amountIdx])
  const { wallet, index: walletIdx } = walletResult

  const excludes = [amountIdx]
  if (walletIdx >= 0) excludes.push(walletIdx)

  const etiqueta = findEtiqueta(tokens, etiquetas, excludes)
  const detalle = tokens.filter((_, i) => !excludes.includes(i) && !(WALLET_ALIASES[tokens[i].toLowerCase()])).join(' ')

  return {
    type: 'diario',
    monto,
    isIngreso,
    wallet,
    etiqueta,
    detalle: detalle || etiqueta?.nombre || '',
    fecha: today(),
  }
}

function parseTarjetaEntry(raw, etiquetas, cuotaMatch) {
  const tokens = raw.split(/\s+/)
  const cuotaActual = parseInt(cuotaMatch[1])
  const cuotaTotal = parseInt(cuotaMatch[2])

  const cuotaToken = tokens.findIndex(t => /^\d+\/\d+$/.test(t))

  const amountResult = extractAmount(tokens)
  if (!amountResult) return null

  const { amount, index: amountIdx } = amountResult
  const montoTotal = amount
  const montoCuota = montoTotal / cuotaTotal

  // Detectar tarjeta
  let tarjeta = null
  let tarjetaIdx = -1
  for (let i = 0; i < tokens.length; i++) {
    if (TARJETA_ALIASES[tokens[i].toLowerCase()]) {
      tarjeta = TARJETA_ALIASES[tokens[i].toLowerCase()]
      tarjetaIdx = i
      break
    }
  }

  const excludes = [amountIdx, cuotaToken]
  if (tarjetaIdx >= 0) excludes.push(tarjetaIdx)

  const etiqueta = findEtiqueta(tokens, etiquetas, excludes)
  const detalle = tokens.filter((_, i) => !excludes.includes(i)).join(' ') || etiqueta?.nombre || ''

  return {
    type: 'tarjeta',
    montoTotal,
    montoCuota,
    cuotaActual,
    cuotaTotal,
    tarjeta: tarjeta || 'visa_santander',
    etiqueta,
    detalle,
    fecha: today(),
  }
}

function parseUSDEntry(raw, etiquetas) {
  const tokens = raw.split(/\s+/)
  const usdIdx = tokens.findIndex(t => t.toLowerCase() === 'usd')
  const amountResult = extractAmount(tokens)
  if (!amountResult) return null

  const { amount, isIngreso, index: amountIdx } = amountResult
  const monto = isIngreso ? amount : -amount

  const walletResult = findWallet(tokens, [amountIdx, usdIdx])
  const { wallet, index: walletIdx } = walletResult

  const excludes = [amountIdx, usdIdx]
  if (walletIdx >= 0) excludes.push(walletIdx)

  const etiqueta = findEtiqueta(tokens, etiquetas, excludes)
  const detalle = tokens.filter((_, i) => !excludes.includes(i)).join(' ') || etiqueta?.nombre || ''

  return {
    type: 'usd',
    monto,
    isIngreso,
    wallet,
    etiqueta,
    detalle,
    fecha: today(),
  }
}
