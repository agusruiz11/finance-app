import { useState } from 'react'
import { Pencil, Trash2, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import EtiquetaBadge from '../components/shared/EtiquetaBadge'
import EtiquetaModal from '../components/shared/EtiquetaModal'
import Modal from '../components/shared/Modal'
import { SkeletonCard } from '../components/shared/Skeleton'
import { useEtiquetas } from '../hooks/useEtiquetas'
import { useTarjetasConfig } from '../hooks/useTarjetas'

function TarjetaConfigRow({ tarjeta, onUpdate }) {
  const [editing, setEditing] = useState(false)
  const [cierre, setCierre] = useState(tarjeta.fecha_cierre)
  const [venc, setVenc] = useState(tarjeta.fecha_vencimiento)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const { error } = await onUpdate(tarjeta.id, { fecha_cierre: parseInt(cierre), fecha_vencimiento: parseInt(venc) })
    if (!error) { toast.success('Actualizado'); setEditing(false) }
    else toast.error('Error')
    setSaving(false)
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div
        className="w-8 h-5 rounded-md flex-shrink-0"
        style={{ backgroundColor: tarjeta.bg_color }}
      />
      <span className="flex-1 text-sm font-medium text-neutral-800 dark:text-neutral-200">{tarjeta.label}</span>
      {editing ? (
        <div className="flex items-center gap-2">
          <div className="text-right">
            <label className="block text-xs text-neutral-400 mb-0.5">Cierre</label>
            <input type="number" min={1} max={31} value={cierre} onChange={e => setCierre(e.target.value)}
              className="w-14 px-2 py-1 text-xs rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none text-center" />
          </div>
          <div className="text-right">
            <label className="block text-xs text-neutral-400 mb-0.5">Vence</label>
            <input type="number" min={1} max={31} value={venc} onChange={e => setVenc(e.target.value)}
              className="w-14 px-2 py-1 text-xs rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-none text-center" />
          </div>
          <button onClick={handleSave} disabled={saving} className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors">{saving ? '...' : 'OK'}</button>
          <button onClick={() => setEditing(false)} className="text-xs text-neutral-400">✕</button>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <span className="text-xs text-neutral-500">Cierre: {tarjeta.fecha_cierre} · Vence: {tarjeta.fecha_vencimiento}</span>
          <button onClick={() => setEditing(true)} className="p-1 text-neutral-400 hover:text-indigo-500 transition-colors">
            <Pencil size={13} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function Settings() {
  const { etiquetas, loading, createEtiqueta, updateEtiqueta, deleteEtiqueta } = useEtiquetas()
  const { tarjetas, loading: loadingTarjetas, updateTarjeta } = useTarjetasConfig()
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [filterCat, setFilterCat] = useState('')

  const handleSave = async (payload) => {
    if (editing) {
      const { error } = await updateEtiqueta(editing.id, payload)
      if (!error) toast.success('Etiqueta actualizada')
      else toast.error('Error al actualizar')
    } else {
      const { error } = await createEtiqueta(payload)
      if (!error) toast.success('Etiqueta creada')
      else toast.error('Error al crear')
    }
    setEditing(null)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const { error } = await deleteEtiqueta(deleteTarget.id)
    if (!error) toast.success('Etiqueta eliminada')
    else toast.error('No se puede eliminar: tiene gastos asociados')
    setDeleting(false)
    setDeleteTarget(null)
  }

  const categorias = ['transporte', 'comida', 'servicios', 'finanzas', 'otros']
  const filtered = filterCat ? etiquetas.filter(e => e.categoria === filterCat) : etiquetas

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-6">
      <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Configuración</h1>

      {/* Sección Etiquetas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Etiquetas</h2>
          <button
            onClick={() => { setEditing(null); setShowModal(true) }}
            className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <Plus size={14} /> Nueva
          </button>
        </div>

        {/* Filtros */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setFilterCat('')}
            className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap transition-colors ${!filterCat ? 'bg-indigo-600 text-white' : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
            Todas
          </button>
          {categorias.map(c => (
            <button key={c} onClick={() => setFilterCat(c)}
              className={`px-3 py-1.5 text-xs rounded-full capitalize whitespace-nowrap transition-colors ${filterCat === c ? 'bg-indigo-600 text-white' : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-2">
            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {filtered.map(et => (
              <div key={et.id} className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex justify-center">
                  <EtiquetaBadge etiqueta={et} size="md" />
                </div>
                <p className="text-xs text-neutral-400 text-center capitalize">{et.categoria}</p>
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => { setEditing(et); setShowModal(true) }}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(et)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sección Tarjetas */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Tarjetas de crédito</h2>
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden divide-y divide-neutral-100 dark:divide-neutral-800">
          {loadingTarjetas ? (
            <div className="p-4"><SkeletonCard /></div>
          ) : (
            tarjetas.map(t => (
              <TarjetaConfigRow key={t.id} tarjeta={t} onUpdate={updateTarjeta} />
            ))
          )}
        </div>
      </div>

      {/* Modal etiqueta */}
      <EtiquetaModal
        open={showModal}
        onClose={() => { setShowModal(false); setEditing(null) }}
        onSave={handleSave}
        initial={editing}
      />

      {/* Modal confirmar eliminar */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Eliminar etiqueta" maxWidth="max-w-sm">
        <div className="space-y-4">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            ¿Eliminar la etiqueta <strong>{deleteTarget?.nombre}</strong>? Esta acción no se puede deshacer.
            Si tiene gastos asociados, la operación fallará.
          </p>
          {deleteTarget && (
            <div className="flex justify-center">
              <EtiquetaBadge etiqueta={deleteTarget} size="md" />
            </div>
          )}
          <div className="flex gap-3">
            <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors">Cancelar</button>
            <button onClick={handleDelete} disabled={deleting} className="flex-1 py-2 text-sm font-medium rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 transition-colors">
              {deleting ? 'Eliminando...' : 'Eliminar'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
