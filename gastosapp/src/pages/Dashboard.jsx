import { useState, useMemo, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Trash2, Pencil, ChevronDown, ChevronUp } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import EtiquetaBadge from '../components/shared/EtiquetaBadge'
import QuickEntry from '../components/QuickEntry/QuickEntry'
import { SkeletonRow } from '../components/shared/Skeleton'
import { useGastos } from '../hooks/useGastos'
import { useEtiquetas } from '../hooks/useEtiquetas'
import { formatARS, formatDate, MESES, WALLET_LABELS } from '../lib/utils'
import { supabase } from '../lib/supabaseClient'

const BILLETERAS = ['mercadopago', 'santander', 'cash_ars', 'lemon', 'binance', 'hsbc', 'munn', 'nube', 'paypal', 'prex', 'belo', 'astropay', 'metamask']

function MonthSelector({ mes, anio, onChange }) {
  const prev = () => {
    if (mes === 1) onChange(12, anio - 1)
    else onChange(mes - 1, anio)
  }
  const next = () => {
    if (mes === 12) onChange(1, anio + 1)
    else onChange(mes + 1, anio)
  }
  return (
    <div className="flex items-center gap-2">
      <button onClick={prev} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <ChevronLeft size={18} className="text-neutral-600 dark:text-neutral-400" />
      </button>
      <span className="text-base font-semibold text-neutral-900 dark:text-white min-w-[140px] text-center">
        {MESES[mes - 1]} {anio}
      </span>
      <button onClick={next} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <ChevronRight size={18} className="text-neutral-600 dark:text-neutral-400" />
      </button>
    </div>
  )
}

function WalletBars({ gastos }) {
  const walletData = useMemo(() => {
    const map = {}
    for (const g of gastos) {
      if (!map[g.billetera]) map[g.billetera] = 0
      map[g.billetera] += g.monto
    }
    return Object.entries(map)
      .map(([wallet, neto]) => ({ wallet, neto }))
      .sort((a, b) => Math.abs(b.neto) - Math.abs(a.neto))
  }, [gastos])

  if (!walletData.length) return null
  const max = Math.max(...walletData.map(w => Math.abs(w.neto)))

  return (
    <div className="space-y-2">
      {walletData.map(({ wallet, neto }) => (
        <div key={wallet} className="flex items-center gap-3">
          <span className="text-xs text-neutral-500 dark:text-neutral-400 w-24 truncate">{WALLET_LABELS[wallet] || wallet}</span>
          <div className="flex-1 h-5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${neto >= 0 ? 'bg-green-500' : 'bg-red-400'}`}
              style={{ width: `${(Math.abs(neto) / max) * 100}%` }}
            />
          </div>
          <span className={`text-xs font-medium w-24 text-right ${neto >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatARS(neto)}
          </span>
        </div>
      ))}
    </div>
  )
}

function GastoRow({ gasto, onDelete, onEdit }) {
  const [expanded, setExpanded] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const handleDelete = async () => {
    if (!confirming) { setConfirming(true); return }
    const { error } = await supabase.from('gastos_diarios').delete().eq('id', gasto.id)
    if (!error) { onDelete(gasto.id); toast.success('Eliminado') }
    else toast.error('Error al eliminar')
    setConfirming(false)
  }

  return (
    <div className="px-3 py-2.5 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 rounded-xl transition-colors">
      <div
        className="flex items-center gap-2 cursor-pointer"
        onClick={() => setExpanded(e => !e)}
      >
        {gasto.etiquetas
          ? <EtiquetaBadge etiqueta={gasto.etiquetas} size="sm" />
          : <span className="text-xs text-neutral-400">Sin etiqueta</span>
        }
        <span className="flex-1 text-sm text-neutral-700 dark:text-neutral-300 truncate">{gasto.detalle}</span>
        <span className="text-xs text-neutral-400 dark:text-neutral-500 hidden sm:block">
          {WALLET_LABELS[gasto.billetera] || gasto.billetera}
        </span>
        <span className={`text-sm font-semibold tabular-nums ${gasto.monto < 0 ? 'text-red-500' : 'text-green-500'}`}>
          {formatARS(gasto.monto)}
        </span>
        {expanded ? <ChevronUp size={14} className="text-neutral-400 flex-shrink-0" /> : <ChevronDown size={14} className="text-neutral-400 flex-shrink-0" />}
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="pt-2 pl-1 flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                {gasto.aclaracion && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">{gasto.aclaracion}</p>
                )}
                <p className="text-xs text-neutral-400">
                  {WALLET_LABELS[gasto.billetera] || gasto.billetera} · {formatDate(gasto.fecha)}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => onEdit(gasto)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={handleDelete}
                  className={`p-1.5 rounded-lg transition-colors ${confirming ? 'bg-red-100 text-red-600 dark:bg-red-900/30' : 'text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Dashboard() {
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())
  const [filterWallet, setFilterWallet] = useState([])
  const [filterCategoria, setFilterCategoria] = useState('')
  const [filterDir, setFilterDir] = useState('') // '' | 'egresos' | 'ingresos'
  const { gastos, loading, fetchGastos, deleteGasto } = useGastos(mes, anio)
  const { etiquetas, createEtiqueta } = useEtiquetas()

  const handleEtiquetaCreada = useCallback((et) => {
    createEtiqueta(et)
  }, [createEtiqueta])

  const filteredGastos = useMemo(() => {
    return gastos.filter(g => {
      if (filterWallet.length > 0 && !filterWallet.includes(g.billetera)) return false
      if (filterCategoria && g.etiquetas?.categoria !== filterCategoria) return false
      if (filterDir === 'egresos' && g.monto >= 0) return false
      if (filterDir === 'ingresos' && g.monto <= 0) return false
      return true
    })
  }, [gastos, filterWallet, filterCategoria, filterDir])

  const { ingresos, egresos } = useMemo(() => {
    let ing = 0, eg = 0
    for (const g of gastos) {
      if (g.monto > 0) ing += g.monto
      else eg += g.monto
    }
    return { ingresos: ing, egresos: eg }
  }, [gastos])

  const grouped = useMemo(() => {
    const map = {}
    for (const g of filteredGastos) {
      if (!map[g.fecha]) map[g.fecha] = []
      map[g.fecha].push(g)
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredGastos])

  const toggleWallet = (w) => {
    setFilterWallet(prev => prev.includes(w) ? prev.filter(x => x !== w) : [...prev, w])
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      {/* Quick Entry */}
      <QuickEntry
        etiquetas={etiquetas}
        onGastoCreado={fetchGastos}
        onEtiquetaCreada={handleEtiquetaCreada}
      />

      {/* Header mes */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800 space-y-4">
        <div className="flex items-center justify-between">
          <MonthSelector mes={mes} anio={anio} onChange={(m, a) => { setMes(m); setAnio(a) }} />
          <div className="text-right">
            <div className={`text-xl font-bold ${ingresos + egresos >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {formatARS(ingresos + egresos)}
            </div>
            <div className="text-xs text-neutral-400">Balance neto</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-3">
            <div className="text-xs text-green-600 dark:text-green-400 mb-1">Ingresos</div>
            <div className="text-base font-bold text-green-600 dark:text-green-400">{formatARS(ingresos)}</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/10 rounded-xl p-3">
            <div className="text-xs text-red-600 dark:text-red-400 mb-1">Egresos</div>
            <div className="text-base font-bold text-red-500">{formatARS(Math.abs(egresos))}</div>
          </div>
        </div>

        {/* Wallet bars */}
        {gastos.length > 0 && (
          <div>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">Por billetera</p>
            <WalletBars gastos={gastos} />
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        {['egresos', 'ingresos'].map(dir => (
          <button
            key={dir}
            onClick={() => setFilterDir(prev => prev === dir ? '' : dir)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${filterDir === dir ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}
          >
            Solo {dir}
          </button>
        ))}
        {['transporte', 'comida', 'servicios', 'finanzas', 'otros'].map(cat => (
          <button
            key={cat}
            onClick={() => setFilterCategoria(prev => prev === cat ? '' : cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${filterCategoria === cat ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Lista de movimientos */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {loading ? (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : grouped.length === 0 ? (
          <div className="p-8 text-center text-neutral-400 text-sm">
            No hay movimientos en {MESES[mes - 1]} {anio}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {grouped.map(([fecha, items]) => (
              <div key={fecha}>
                <div className="px-4 py-2 bg-neutral-50 dark:bg-neutral-800/50 flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                    {formatDate(fecha)}
                  </span>
                  <span className={`text-xs font-medium ${items.reduce((s, g) => s + g.monto, 0) < 0 ? 'text-red-500' : 'text-green-500'}`}>
                    {formatARS(items.reduce((s, g) => s + g.monto, 0))}
                  </span>
                </div>
                <div className="px-1 py-1 space-y-0.5">
                  {items.map(g => (
                    <GastoRow
                      key={g.id}
                      gasto={g}
                      onDelete={deleteGasto}
                      onEdit={() => {}}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
