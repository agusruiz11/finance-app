import { useState, useRef, useEffect, useCallback } from 'react'
import { Plus, X, Check, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import EtiquetaBadge from '../shared/EtiquetaBadge'
import EtiquetaModal from '../shared/EtiquetaModal'
import { parseQuickEntry, formatARS, formatUSD, today, WALLET_LABELS } from '../../lib/utils'
import { supabase } from '../../lib/supabaseClient'

export default function QuickEntry({ etiquetas, onGastoCreado, onEtiquetaCreada }) {
  const [input, setInput] = useState('')
  const [parsed, setParsed] = useState(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [showPreview, setShowPreview] = useState(false)
  const [editFecha, setEditFecha] = useState(today())
  const [editDetalle, setEditDetalle] = useState('')
  const [editAclaracion, setEditAclaracion] = useState('')
  const [saving, setSaving] = useState(false)
  const [showEtiquetaModal, setShowEtiquetaModal] = useState(false)
  const inputRef = useRef(null)
  const dropdownRef = useRef(null)

  const computeSuggestions = useCallback((text) => {
    if (!text.trim() || text.trim().length < 2) return []
    const lower = text.toLowerCase()
    return etiquetas.filter(e =>
      e.nombre.toLowerCase().includes(lower) ||
      lower.split(' ').some(w => w.length > 1 && e.nombre.toLowerCase().includes(w))
    ).slice(0, 6)
  }, [etiquetas])

  useEffect(() => {
    if (!input.trim()) {
      setParsed(null)
      setSuggestions([])
      setShowDropdown(false)
      return
    }
    const result = parseQuickEntry(input, etiquetas)
    setParsed(result)
    const sugs = computeSuggestions(input)
    setSuggestions(sugs)
    setShowDropdown(sugs.length > 0 && !showPreview)
  }, [input, etiquetas, computeSuggestions, showPreview])

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter' && parsed) {
      setEditFecha(parsed.fecha || today())
      setEditDetalle(parsed.detalle || '')
      setEditAclaracion('')
      setShowPreview(true)
      setShowDropdown(false)
    }
    if (e.key === 'Escape') {
      setShowDropdown(false)
      setShowPreview(false)
    }
  }

  const handleSuggestionClick = (etiqueta) => {
    // Reemplazar la parte de texto que matchea con el nombre de la etiqueta
    const tokens = input.split(/\s+/)
    const isWallet = (t) => ['mp','meli','mercadopago','san','santander','cash','efectivo','lem','lemon','bin','binance','hsbc','munn','nube','paypal','prex','belo','astropay','metamask'].includes(t.toLowerCase())
    const isAmount = (t) => !isNaN(parseFloat(t.replace(/[+$,]/g, ''))) && parseFloat(t.replace(/[+$,]/g, '')) > 0
    const preserved = tokens.filter(t => isAmount(t) || isWallet(t) || t.startsWith('+'))
    const newInput = [...preserved, etiqueta.nombre].join(' ')
    setInput(newInput)
    setShowDropdown(false)
    inputRef.current?.focus()
  }

  const handleConfirm = async () => {
    if (!parsed) return
    setSaving(true)
    try {
      if (parsed.type === 'diario') {
        const { error } = await supabase.from('gastos_diarios').insert({
          fecha: editFecha,
          detalle: editDetalle || parsed.detalle,
          monto: parsed.monto,
          billetera: parsed.wallet,
          etiqueta_id: parsed.etiqueta?.id || null,
          aclaracion: editAclaracion || null,
        })
        if (error) throw error
        toast.success('Gasto guardado')
        onGastoCreado?.()
      } else if (parsed.type === 'usd') {
        const { error } = await supabase.from('movimientos_usd').insert({
          fecha: editFecha,
          detalle: editDetalle || parsed.detalle,
          monto: parsed.monto,
          billetera: parsed.wallet,
          tipo_moneda: 'USD',
        })
        if (error) throw error
        toast.success('Movimiento USD guardado')
        onGastoCreado?.()
      } else if (parsed.type === 'tarjeta') {
        const grupoCuotas = crypto.randomUUID()
        const registros = []
        const [y, m] = editFecha.split('-').map(Number)
        for (let i = 0; i < parsed.cuotaTotal; i++) {
          let mes = m + i
          let anio = y
          while (mes > 12) { mes -= 12; anio++ }
          registros.push({
            fecha: editFecha,
            detalle: editDetalle || parsed.detalle,
            monto_cuota: parsed.montoCuota,
            monto_total: parsed.montoTotal,
            tarjeta: parsed.tarjeta,
            cuota_actual: i + 1,
            cuota_total: parsed.cuotaTotal,
            etiqueta_id: parsed.etiqueta?.id || null,
            mes_cobro: mes,
            anio_cobro: anio,
            grupo_cuotas: grupoCuotas,
          })
        }
        const { error } = await supabase.from('gastos_tarjeta').insert(registros)
        if (error) throw error
        toast.success(`${parsed.cuotaTotal} cuota(s) de tarjeta guardadas`)
        onGastoCreado?.()
      }
      setInput('')
      setParsed(null)
      setShowPreview(false)
    } catch (e) {
      toast.error('Error al guardar: ' + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleEtiquetaSave = async (payload) => {
    const { data, error } = await supabase.from('etiquetas').insert(payload).select().single()
    if (!error) {
      onEtiquetaCreada?.(data)
      toast.success('Etiqueta creada')
    } else {
      toast.error('Error al crear etiqueta')
    }
  }

  const typeLabel = parsed?.type === 'usd' ? 'USD' : parsed?.type === 'tarjeta' ? 'Tarjeta' : 'Diario'

  return (
    <div className="relative w-full">
      {/* Input bar */}
      <div className={`flex items-center gap-2 px-4 py-3 bg-white dark:bg-neutral-900 border ${showPreview ? 'border-indigo-500' : 'border-neutral-200 dark:border-neutral-800'} rounded-2xl shadow-sm transition-colors`}>
        <Plus size={18} className="text-neutral-400 flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
          placeholder="1500 uber mp · +50000 sueldo san · uber visa_bbva 4500 3/6 · 50 usd binance"
          className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none"
        />
        {parsed && !showPreview && (
          <button
            onClick={() => { setEditFecha(parsed.fecha); setEditDetalle(parsed.detalle); setShowPreview(true); setShowDropdown(false) }}
            className="flex-shrink-0 px-3 py-1 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Confirmar
          </button>
        )}
        {input && (
          <button onClick={() => { setInput(''); setParsed(null); setShowPreview(false) }} className="text-neutral-400 hover:text-neutral-600">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Dropdown sugerencias */}
      <AnimatePresence>
        {showDropdown && suggestions.length > 0 && (
          <motion.div
            ref={dropdownRef}
            className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-lg z-40 overflow-hidden"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
          >
            <div className="p-1">
              {suggestions.map(et => (
                <button
                  key={et.id}
                  onClick={() => handleSuggestionClick(et)}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-left"
                >
                  <EtiquetaBadge etiqueta={et} size="sm" />
                  <span className="text-neutral-500 dark:text-neutral-400 text-xs">{et.categoria}</span>
                </button>
              ))}
              <button
                onClick={() => { setShowEtiquetaModal(true); setShowDropdown(false) }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-indigo-600 dark:text-indigo-400"
              >
                <Plus size={14} />
                Crear nueva etiqueta
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview de confirmacion */}
      <AnimatePresence>
        {showPreview && parsed && (
          <motion.div
            className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-neutral-900 border border-indigo-200 dark:border-indigo-800 rounded-xl shadow-lg z-40 p-4 space-y-3"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">{typeLabel}</span>
              <button onClick={() => setShowPreview(false)} className="text-neutral-400 hover:text-neutral-600">
                <X size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-neutral-500 mb-1">Fecha</label>
                <input
                  type="date"
                  value={editFecha}
                  onChange={e => setEditFecha(e.target.value)}
                  className="w-full px-2 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-500 mb-1">Monto</label>
                <div className={`text-lg font-bold ${parsed.monto < 0 ? 'text-red-500' : 'text-green-500'}`}>
                  {parsed.type === 'usd'
                    ? formatUSD(Math.abs(parsed.monto))
                    : parsed.type === 'tarjeta'
                    ? formatARS(parsed.montoTotal)
                    : formatARS(Math.abs(parsed.monto))}
                  {parsed.type === 'tarjeta' && (
                    <span className="ml-1 text-xs text-neutral-400">{parsed.cuotaActual}/{parsed.cuotaTotal}</span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-500 mb-1">Detalle</label>
              <input
                type="text"
                value={editDetalle}
                onChange={e => setEditDetalle(e.target.value)}
                className="w-full px-2 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {parsed.etiqueta && <EtiquetaBadge etiqueta={parsed.etiqueta} size="sm" />}
              <span className="text-xs text-neutral-500">
                {parsed.type === 'tarjeta' ? parsed.tarjeta : WALLET_LABELS[parsed.wallet] || parsed.wallet}
              </span>
              {parsed.type === 'tarjeta' && (
                <span className="text-xs text-neutral-400">Cuota {formatARS(parsed.montoCuota)}/mes</span>
              )}
            </div>

            <div>
              <label className="block text-xs text-neutral-500 mb-1">Aclaración (opcional)</label>
              <input
                type="text"
                value={editAclaracion}
                onChange={e => setEditAclaracion(e.target.value)}
                className="w-full px-2 py-1.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setShowPreview(false)}
                className="flex-1 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
              >
                Editar
              </button>
              <button
                onClick={handleConfirm}
                disabled={saving}
                className="flex-1 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1"
              >
                <Check size={14} />
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <EtiquetaModal
        open={showEtiquetaModal}
        onClose={() => setShowEtiquetaModal(false)}
        onSave={handleEtiquetaSave}
      />
    </div>
  )
}
