import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useGastos(mes, anio) {
  const [gastos, setGastos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchGastos = useCallback(async () => {
    if (!mes || !anio) return
    setLoading(true)
    const { data, error } = await supabase
      .from('gastos_diarios')
      .select('*, etiquetas(*)')
      .eq('mes', mes)
      .eq('anio', anio)
      .order('fecha', { ascending: false })
    if (!error) setGastos(data || [])
    setLoading(false)
  }, [mes, anio])

  useEffect(() => { fetchGastos() }, [fetchGastos])

  const createGasto = async (payload) => {
    const { data, error } = await supabase
      .from('gastos_diarios')
      .insert(payload)
      .select('*, etiquetas(*)')
      .single()
    if (!error) setGastos(prev => [data, ...prev].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)))
    return { data, error }
  }

  const updateGasto = async (id, payload) => {
    const { data, error } = await supabase
      .from('gastos_diarios')
      .update(payload)
      .eq('id', id)
      .select('*, etiquetas(*)')
      .single()
    if (!error) setGastos(prev => prev.map(g => g.id === id ? data : g))
    return { data, error }
  }

  const deleteGasto = async (id) => {
    const { error } = await supabase.from('gastos_diarios').delete().eq('id', id)
    if (!error) setGastos(prev => prev.filter(g => g.id !== id))
    return { error }
  }

  return { gastos, loading, fetchGastos, createGasto, updateGasto, deleteGasto }
}

export function useMovimientosUSD() {
  const [movimientos, setMovimientos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchMovimientos = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('movimientos_usd')
      .select('*')
      .order('fecha', { ascending: false })
    if (!error) setMovimientos(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchMovimientos() }, [])

  const createMovimiento = async (payload) => {
    const { data, error } = await supabase
      .from('movimientos_usd')
      .insert(payload)
      .select()
      .single()
    if (!error) setMovimientos(prev => [data, ...prev])
    return { data, error }
  }

  const deleteMovimiento = async (id) => {
    const { error } = await supabase.from('movimientos_usd').delete().eq('id', id)
    if (!error) setMovimientos(prev => prev.filter(m => m.id !== id))
    return { error }
  }

  return { movimientos, loading, fetchMovimientos, createMovimiento, deleteMovimiento }
}
