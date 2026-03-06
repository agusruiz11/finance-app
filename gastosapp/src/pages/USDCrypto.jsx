import { useState, useEffect, useMemo } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../components/shared/Modal'
import { SkeletonRow } from '../components/shared/Skeleton'
import { useMovimientosUSD } from '../hooks/useGastos'
import { formatUSD, formatDateShort } from '../lib/utils'
import { supabase } from '../lib/supabaseClient'

const BILLETERAS_USD = ['binance', 'lemon', 'metamask', 'paypal', 'prex', 'belo', 'astropay', 'munn', 'nube']
const TIPOS = ['USD', 'USDT', 'USDC']

function MovimientoForm({ onSave, onClose }) {
  const [form, setForm] = useState({
    fecha: new Date().toISOString().split('T')[0],
    detalle: '',
    monto: '',
    billetera: 'binance',
    tipo_moneda: 'USD',
    nota: '',
    isIngreso: false,
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSave = async () => {
    if (!form.detalle || !form.monto) return
    setSaving(true)
    const monto = form.isIngreso ? parseFloat(form.monto) : -parseFloat(form.monto)
    await onSave({ fecha: form.fecha, detalle: form.detalle, monto, billetera: form.billetera, tipo_moneda: form.tipo_moneda, nota: form.nota || null })
    setSaving(false)
    onClose()
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[false, true].map(ing => (
          <button key={String(ing)} onClick={() => set('isIngreso', ing)}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${form.isIngreso === ing ? (ing ? 'bg-green-500 text-white' : 'bg-red-500 text-white') : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
            {ing ? 'Entrada' : 'Salida'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Fecha</label>
          <input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Monto</label>
          <input type="number" value={form.monto} onChange={e => set('monto', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="0" />
        </div>
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Detalle</label>
        <input value={form.detalle} onChange={e => set('detalle', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Ej: Compra USDT" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Billetera</label>
          <select value={form.billetera} onChange={e => set('billetera', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {BILLETERAS_USD.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Tipo</label>
          <select value={form.tipo_moneda} onChange={e => set('tipo_moneda', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Nota</label>
        <input value={form.nota} onChange={e => set('nota', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Opcional" />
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

function TabUSD() {
  const { movimientos, loading, createMovimiento, deleteMovimiento } = useMovimientosUSD()
  const [showForm, setShowForm] = useState(false)
  const [filterBilletera, setFilterBilletera] = useState('')

  const balanceByWallet = useMemo(() => {
    const map = {}
    for (const m of movimientos) {
      if (!map[m.billetera]) map[m.billetera] = 0
      map[m.billetera] += m.monto
    }
    return Object.entries(map).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  }, [movimientos])

  const totalUSD = balanceByWallet.reduce((s, [, v]) => s + v, 0)

  const filtered = filterBilletera ? movimientos.filter(m => m.billetera === filterBilletera) : movimientos

  const handleSave = async (payload) => {
    const { error } = await createMovimiento(payload)
    if (!error) toast.success('Movimiento guardado')
    else toast.error('Error')
    setShowForm(false)
  }

  const handleDelete = async (id) => {
    const { error } = await deleteMovimiento(id)
    if (!error) toast.success('Eliminado')
    else toast.error('Error')
  }

  return (
    <div className="space-y-4">
      {/* Balance total */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800">
        <p className="text-xs text-neutral-500 mb-1">Balance total USD</p>
        <p className={`text-2xl font-bold ${totalUSD >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatUSD(totalUSD)}</p>
        {balanceByWallet.length > 0 && (
          <div className="mt-3 space-y-2">
            {balanceByWallet.map(([wallet, saldo]) => (
              <div key={wallet} className="flex justify-between text-sm">
                <span className="text-neutral-600 dark:text-neutral-400 capitalize">{wallet}</span>
                <span className={`font-medium ${saldo >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatUSD(saldo)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filtros + agregar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setFilterBilletera('')}
            className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition-colors ${!filterBilletera ? 'bg-indigo-600 text-white' : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
            Todas
          </button>
          {[...new Set(movimientos.map(m => m.billetera))].map(b => (
            <button key={b} onClick={() => setFilterBilletera(b)}
              className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition-colors ${filterBilletera === b ? 'bg-indigo-600 text-white' : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
              {b}
            </button>
          ))}
        </div>
        <button onClick={() => setShowForm(true)}
          className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
          <Plus size={14} /> Agregar
        </button>
      </div>

      {/* Lista */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {loading ? (
          <div>{[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}</div>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-400">Sin movimientos</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {filtered.map(m => (
              <div key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-800 dark:text-neutral-200 truncate">{m.detalle}</p>
                  <p className="text-xs text-neutral-400">{m.billetera} · {m.tipo_moneda} · {formatDateShort(m.fecha)}</p>
                </div>
                <span className={`text-sm font-semibold tabular-nums ${m.monto >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {m.monto >= 0 ? '+' : ''}{formatUSD(m.monto)}
                </span>
                <button onClick={() => handleDelete(m.id)} className="p-1 text-neutral-300 hover:text-red-500 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Movimiento USD">
        <MovimientoForm onSave={handleSave} onClose={() => setShowForm(false)} />
      </Modal>
    </div>
  )
}

function TabCrypto() {
  const [portfolio, setPortfolio] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [editCantidad, setEditCantidad] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [newForm, setNewForm] = useState({ asset: '', cantidad: '', billetera: 'binance' })

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('crypto_portfolio').select('*').order('asset')
      setPortfolio(data || [])
      setLoading(false)
    }
    fetch()
  }, [])

  const grouped = useMemo(() => {
    const map = {}
    for (const p of portfolio) {
      if (!map[p.asset]) map[p.asset] = { asset: p.asset, total: 0, wallets: [] }
      map[p.asset].total += p.cantidad
      map[p.asset].wallets.push(p)
    }
    return Object.values(map).sort((a, b) => a.asset.localeCompare(b.asset))
  }, [portfolio])

  const handleEditSave = async (id) => {
    const cantidad = parseFloat(editCantidad)
    if (isNaN(cantidad)) return
    const { data, error } = await supabase.from('crypto_portfolio').update({ cantidad, updated_at: new Date().toISOString() }).eq('id', id).select().single()
    if (!error) { setPortfolio(prev => prev.map(p => p.id === id ? data : p)); toast.success('Actualizado') }
    else toast.error('Error')
    setEditingId(null)
  }

  const handleAdd = async () => {
    if (!newForm.asset || !newForm.cantidad) return
    const { data, error } = await supabase.from('crypto_portfolio').upsert({
      asset: newForm.asset.toUpperCase(),
      cantidad: parseFloat(newForm.cantidad),
      billetera: newForm.billetera,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'asset,billetera' }).select().single()
    if (!error) { setPortfolio(prev => { const existing = prev.findIndex(p => p.id === data.id); return existing >= 0 ? prev.map(p => p.id === data.id ? data : p) : [...prev, data] }); toast.success('Guardado') }
    else toast.error('Error')
    setShowForm(false)
    setNewForm({ asset: '', cantidad: '', billetera: 'binance' })
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
          <Plus size={14} /> Agregar asset
        </button>
      </div>

      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        {loading ? (
          <div>{[...Array(4)].map((_, i) => <SkeletonRow key={i} />)}</div>
        ) : grouped.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-400">Sin assets en portfolio</p>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {grouped.map(({ asset, total, wallets }) => (
              <div key={asset}>
                <div className="px-4 py-2.5 bg-neutral-50 dark:bg-neutral-800/50 flex items-center justify-between">
                  <span className="text-sm font-bold text-neutral-900 dark:text-white">{asset}</span>
                  <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">{total.toFixed(6)}</span>
                </div>
                {wallets.map(w => (
                  <div key={w.id} className="flex items-center gap-3 px-4 py-2 pl-8">
                    <span className="flex-1 text-xs text-neutral-500">{w.billetera}</span>
                    {editingId === w.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={editCantidad}
                          onChange={e => setEditCantidad(e.target.value)}
                          className="w-24 px-2 py-1 text-xs rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none"
                          onKeyDown={e => { if (e.key === 'Enter') handleEditSave(w.id); if (e.key === 'Escape') setEditingId(null) }}
                          autoFocus
                        />
                        <button onClick={() => handleEditSave(w.id)} className="text-xs text-indigo-600 font-medium">OK</button>
                        <button onClick={() => setEditingId(null)} className="text-xs text-neutral-400">✕</button>
                      </div>
                    ) : (
                      <>
                        <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200 tabular-nums">{w.cantidad.toFixed(6)}</span>
                        <button onClick={() => { setEditingId(w.id); setEditCantidad(String(w.cantidad)) }} className="p-1 text-neutral-300 hover:text-indigo-500 transition-colors">
                          <Pencil size={12} />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Agregar / actualizar asset">
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-neutral-500 mb-1">Asset</label>
            <input value={newForm.asset} onChange={e => setNewForm(p => ({ ...p, asset: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="BTC, ETH, USDT..." />
          </div>
          <div>
            <label className="block text-xs text-neutral-500 mb-1">Cantidad</label>
            <input type="number" value={newForm.cantidad} onChange={e => setNewForm(p => ({ ...p, cantidad: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="0" />
          </div>
          <div>
            <label className="block text-xs text-neutral-500 mb-1">Billetera</label>
            <select value={newForm.billetera} onChange={e => setNewForm(p => ({ ...p, billetera: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {['binance', 'lemon', 'metamask', 'munn'].map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowForm(false)} className="flex-1 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">Cancelar</button>
            <button onClick={handleAdd} className="flex-1 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors">Guardar</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default function USDCrypto() {
  const [tab, setTab] = useState('usd')

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      <h1 className="text-xl font-bold text-neutral-900 dark:text-white">USD & Crypto</h1>
      <div className="flex gap-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl p-1">
        {['usd', 'crypto'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${tab === t ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400'}`}>
            {t === 'usd' ? 'USD' : 'Crypto'}
          </button>
        ))}
      </div>
      {tab === 'usd' ? <TabUSD /> : <TabCrypto />}
    </div>
  )
}
