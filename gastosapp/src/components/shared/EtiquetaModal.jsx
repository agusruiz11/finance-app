import { useState, useEffect } from 'react'
import Modal from './Modal'
import EtiquetaBadge from './EtiquetaBadge'

const CATEGORIAS = ['transporte', 'comida', 'servicios', 'finanzas', 'otros']

const defaultForm = {
  nombre: '',
  bg_color: '#4F46E5',
  font_color: '#FFFFFF',
  bold: false,
  emoji: '',
  categoria: 'otros',
  clearbit_domain: '',
}

export default function EtiquetaModal({ open, onClose, onSave, initial = null }) {
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) setForm(initial ? { ...defaultForm, ...initial } : defaultForm)
  }, [open, initial])

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }))

  const previewEtiqueta = {
    nombre: form.nombre || 'Preview',
    bg_color: form.bg_color,
    font_color: form.font_color,
    bold: form.bold,
    emoji: form.emoji,
    clearbit_domain: form.clearbit_domain,
  }

  const handleSave = async () => {
    if (!form.nombre.trim()) return
    setSaving(true)
    const payload = {
      nombre: form.nombre.trim(),
      bg_color: form.bg_color,
      font_color: form.font_color,
      bold: form.bold,
      emoji: form.emoji || null,
      categoria: form.categoria,
      clearbit_domain: form.clearbit_domain || null,
    }
    await onSave(payload)
    setSaving(false)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Editar etiqueta' : 'Nueva etiqueta'}>
      <div className="space-y-4">
        {/* Preview */}
        <div className="flex items-center justify-center py-3">
          <EtiquetaBadge etiqueta={previewEtiqueta} size="md" />
        </div>

        {/* Nombre */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Nombre</label>
          <input
            type="text"
            value={form.nombre}
            onChange={e => set('nombre', e.target.value)}
            placeholder="Ej: Netflix"
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Colores */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Color fondo</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.bg_color}
                onChange={e => set('bg_color', e.target.value)}
                className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={form.bg_color}
                onChange={e => set('bg_color', e.target.value)}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Color texto</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.font_color}
                onChange={e => set('font_color', e.target.value)}
                className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-neutral-700 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={form.font_color}
                onChange={e => set('font_color', e.target.value)}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Emoji + Bold */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Emoji (opcional)</label>
            <input
              type="text"
              value={form.emoji}
              onChange={e => set('emoji', e.target.value)}
              placeholder="🎯"
              maxLength={4}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Categoría</label>
            <select
              value={form.categoria}
              onChange={e => set('categoria', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIAS.map(c => (
                <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Clearbit domain */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">Dominio Clearbit (opcional)</label>
          <input
            type="text"
            value={form.clearbit_domain}
            onChange={e => set('clearbit_domain', e.target.value)}
            placeholder="spotify.com"
            className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Bold toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => set('bold', !form.bold)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.bold ? 'bg-indigo-600' : 'bg-neutral-300 dark:bg-neutral-600'}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.bold ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
          <span className="text-sm text-neutral-700 dark:text-neutral-300">Negrita</span>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.nombre.trim()}
            className="flex-1 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
