import { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus, Pencil, Power } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '../components/shared/Modal'
import EtiquetaBadge from '../components/shared/EtiquetaBadge'
import { SkeletonRow } from '../components/shared/Skeleton'
import { useEtiquetas } from '../hooks/useEtiquetas'
import { formatARS, formatUSD, MESES } from '../lib/utils'
import { supabase } from '../lib/supabaseClient'

function useGastosFijos() {
  const [gastos, setGastos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    setLoading(true)
    const { data } = await supabase.from('gastos_fijos').select('*, etiquetas(*)').order('nombre')
    setGastos(data || [])
    setLoading(false)
  }

  useEffect(() => { fetch() }, [])

  return { gastos, setGastos, loading, refetch: fetch }
}

function usePagos(mes, anio, gastosFijos) {
  const [pagos, setPagos] = useState({})

  useEffect(() => {
    if (!gastosFijos.length) return
    const fetchPagos = async () => {
      const ids = gastosFijos.map(g => g.id)
      const { data } = await supabase
        .from('gastos_fijos_pagos')
        .select('*')
        .in('gasto_fijo_id', ids)
        .eq('mes', mes)
        .eq('anio', anio)
      const map = {}
      for (const p of data || []) map[p.gasto_fijo_id] = p
      setPagos(map)
    }
    fetchPagos()
  }, [mes, anio, gastosFijos])

  const togglePago = async (gastoFijoId) => {
    const existing = pagos[gastoFijoId]
    if (existing) {
      const newVal = !existing.pagado
      const { data } = await supabase
        .from('gastos_fijos_pagos')
        .update({ pagado: newVal, fecha_pago: newVal ? new Date().toISOString().split('T')[0] : null })
        .eq('id', existing.id)
        .select()
        .single()
      if (data) setPagos(prev => ({ ...prev, [gastoFijoId]: data }))
    } else {
      const { data } = await supabase
        .from('gastos_fijos_pagos')
        .insert({ gasto_fijo_id: gastoFijoId, mes, anio, pagado: true, fecha_pago: new Date().toISOString().split('T')[0] })
        .select()
        .single()
      if (data) setPagos(prev => ({ ...prev, [gastoFijoId]: data }))
    }
  }

  return { pagos, togglePago }
}

const MEDIOS = ['visa_santander', 'mastercard_bbva', 'visa_bbva', 'amex', 'mercadopago', 'transferencia', 'externo', 'cash_ars']

function GastoFijoForm({ initial, etiquetas, onSave, onClose }) {
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    monto: initial?.monto || '',
    monto_usd: initial?.monto_usd || '',
    medio_pago: initial?.medio_pago || 'mercadopago',
    etiqueta_id: initial?.etiqueta_id || '',
    nota: initial?.nota || '',
    activo: initial?.activo ?? true,
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSave = async () => {
    if (!form.nombre.trim()) return
    setSaving(true)
    const payload = {
      nombre: form.nombre.trim(),
      monto: form.monto ? parseFloat(form.monto) : null,
      monto_usd: form.monto_usd ? parseFloat(form.monto_usd) : null,
      medio_pago: form.medio_pago,
      etiqueta_id: form.etiqueta_id || null,
      nota: form.nota || null,
      activo: form.activo,
    }
    await onSave(payload)
    setSaving(false)
    onClose()
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Nombre</label>
        <input value={form.nombre} onChange={e => set('nombre', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Ej: Netflix" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Monto ARS</label>
          <input type="number" value={form.monto} onChange={e => set('monto', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="0" />
        </div>
        <div>
          <label className="block text-xs text-neutral-500 mb-1">Monto USD</label>
          <input type="number" value={form.monto_usd} onChange={e => set('monto_usd', e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="0" />
        </div>
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Medio de pago</label>
        <select value={form.medio_pago} onChange={e => set('medio_pago', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
          {MEDIOS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Etiqueta</label>
        <select value={form.etiqueta_id} onChange={e => set('etiqueta_id', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">Sin etiqueta</option>
          {etiquetas.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs text-neutral-500 mb-1">Nota</label>
        <input value={form.nota} onChange={e => set('nota', e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Opcional" />
      </div>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => set('activo', !form.activo)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.activo ? 'bg-indigo-600' : 'bg-neutral-300 dark:bg-neutral-600'}`}>
          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.activo ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
        <span className="text-sm text-neutral-700 dark:text-neutral-300">Activo</span>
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

export default function GastosFijos() {
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())
  const { gastos, loading, refetch } = useGastosFijos()
  const { pagos, togglePago } = usePagos(mes, anio, gastos)
  const { etiquetas } = useEtiquetas()
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)

  const activos = gastos.filter(g => g.activo)
  const inactivos = gastos.filter(g => !g.activo)

  const totalARS = activos.reduce((s, g) => s + (g.monto || 0), 0)
  const totalUSD = activos.reduce((s, g) => s + (g.monto_usd || 0), 0)

  const handleSave = async (payload) => {
    if (editing) {
      const { error } = await supabase.from('gastos_fijos').update(payload).eq('id', editing.id)
      if (!error) { toast.success('Actualizado'); refetch() }
      else toast.error('Error')
    } else {
      const { error } = await supabase.from('gastos_fijos').insert(payload)
      if (!error) { toast.success('Creado'); refetch() }
      else toast.error('Error')
    }
    setEditing(null)
    setShowModal(false)
  }

  const handleToggleActivo = async (g) => {
    const { error } = await supabase.from('gastos_fijos').update({ activo: !g.activo }).eq('id', g.id)
    if (!error) refetch()
    else toast.error('Error')
  }

  const prevMonth = () => mes === 1 ? (setMes(12), setAnio(anio - 1)) : setMes(mes - 1)
  const nextMonth = () => mes === 12 ? (setMes(1), setAnio(anio + 1)) : setMes(mes + 1)

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Gastos Fijos</h1>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"><ChevronLeft size={18} className="text-neutral-600 dark:text-neutral-400" /></button>
          <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 min-w-[120px] text-center">{MESES[mes - 1]} {anio}</span>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"><ChevronRight size={18} className="text-neutral-600 dark:text-neutral-400" /></button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800">
          <p className="text-xs text-neutral-500 mb-1">Total ARS</p>
          <p className="text-lg font-bold text-neutral-900 dark:text-white">{formatARS(totalARS)}</p>
        </div>
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800">
          <p className="text-xs text-neutral-500 mb-1">Total USD</p>
          <p className="text-lg font-bold text-neutral-900 dark:text-white">{formatUSD(totalUSD)}</p>
        </div>
      </div>

      {/* Lista activos */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-white">Activos</h2>
          <button
            onClick={() => { setEditing(null); setShowModal(true) }}
            className="flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors"
          >
            <Plus size={14} /> Agregar
          </button>
        </div>

        {loading ? (
          <div>{[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}</div>
        ) : (
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {activos.map(g => {
              const pago = pagos[g.id]
              return (
                <div key={g.id} className="flex items-center gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={pago?.pagado || false}
                    onChange={() => togglePago(g.id)}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {g.etiquetas && <EtiquetaBadge etiqueta={g.etiquetas} size="sm" />}
                      {!g.etiquetas && <span className="text-sm font-medium text-neutral-900 dark:text-white">{g.nombre}</span>}
                    </div>
                    <div className="flex gap-2 mt-0.5">
                      <span className="text-xs text-neutral-400">{g.medio_pago}</span>
                      {g.nota && <span className="text-xs text-neutral-400">· {g.nota}</span>}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {g.monto && <div className="text-sm font-semibold text-neutral-900 dark:text-white">{formatARS(g.monto)}</div>}
                    {g.monto_usd && <div className="text-sm font-semibold text-green-600">{formatUSD(g.monto_usd)}</div>}
                    {!g.monto && !g.monto_usd && <span className="text-xs text-neutral-400">Variable</span>}
                  </div>
                  <button onClick={() => { setEditing(g); setShowModal(true) }} className="p-1 text-neutral-400 hover:text-indigo-500 transition-colors flex-shrink-0">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => handleToggleActivo(g)} className="p-1 text-neutral-400 hover:text-red-500 transition-colors flex-shrink-0">
                    <Power size={13} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Lista inactivos */}
      {inactivos.length > 0 && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden opacity-60">
          <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
            <h2 className="text-sm font-semibold text-neutral-500">Inactivos</h2>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {inactivos.map(g => (
              <div key={g.id} className="flex items-center gap-3 px-4 py-2.5">
                {g.etiquetas && <EtiquetaBadge etiqueta={g.etiquetas} size="sm" />}
                {!g.etiquetas && <span className="text-sm text-neutral-500">{g.nombre}</span>}
                <div className="flex-1" />
                <button onClick={() => handleToggleActivo(g)} className="p-1 text-neutral-400 hover:text-green-500 transition-colors">
                  <Power size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => { setShowModal(false); setEditing(null) }} title={editing ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}>
        <GastoFijoForm
          initial={editing}
          etiquetas={etiquetas}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditing(null) }}
        />
      </Modal>
    </div>
  )
}
