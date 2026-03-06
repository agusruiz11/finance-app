import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useEtiquetas() {
  const [etiquetas, setEtiquetas] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchEtiquetas = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('etiquetas')
      .select('*')
      .order('nombre')
    if (!error) setEtiquetas(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchEtiquetas() }, [])

  const createEtiqueta = async (payload) => {
    const { data, error } = await supabase
      .from('etiquetas')
      .insert(payload)
      .select()
      .single()
    if (!error) setEtiquetas(prev => [...prev, data].sort((a, b) => a.nombre.localeCompare(b.nombre)))
    return { data, error }
  }

  const updateEtiqueta = async (id, payload) => {
    const { data, error } = await supabase
      .from('etiquetas')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (!error) setEtiquetas(prev => prev.map(e => e.id === id ? data : e))
    return { data, error }
  }

  const deleteEtiqueta = async (id) => {
    const { error } = await supabase.from('etiquetas').delete().eq('id', id)
    if (!error) setEtiquetas(prev => prev.filter(e => e.id !== id))
    return { error }
  }

  return { etiquetas, loading, fetchEtiquetas, createEtiqueta, updateEtiqueta, deleteEtiqueta }
}
