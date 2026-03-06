import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useTarjetasConfig() {
  const [tarjetas, setTarjetas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('tarjetas_config').select('*').order('nombre')
      setTarjetas(data || [])
      setLoading(false)
    }
    fetch()
  }, [])

  const updateTarjeta = async (id, payload) => {
    const { data, error } = await supabase
      .from('tarjetas_config')
      .update(payload)
      .eq('id', id)
      .select()
      .single()
    if (!error) setTarjetas(prev => prev.map(t => t.id === id ? data : t))
    return { data, error }
  }

  return { tarjetas, loading, updateTarjeta }
}

export function useGastosTarjeta(mes, anio) {
  const [gastos, setGastos] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchGastos = useCallback(async () => {
    if (!mes || !anio) return
    setLoading(true)
    const { data, error } = await supabase
      .from('gastos_tarjeta')
      .select('*, etiquetas(*)')
      .eq('mes_cobro', mes)
      .eq('anio_cobro', anio)
      .order('fecha', { ascending: false })
    if (!error) setGastos(data || [])
    setLoading(false)
  }, [mes, anio])

  useEffect(() => { fetchGastos() }, [fetchGastos])

  const createGastosTarjeta = async (payload, cuotas) => {
    const grupoCuotas = crypto.randomUUID()
    const registros = []
    const fechaBase = new Date(payload.fecha)
    const mesBase = fechaBase.getMonth() + 1
    const anioBase = fechaBase.getFullYear()

    for (let i = 0; i < cuotas; i++) {
      let m = mesBase + i
      let a = anioBase
      while (m > 12) { m -= 12; a++ }
      registros.push({
        ...payload,
        cuota_actual: i + 1,
        cuota_total: cuotas,
        mes_cobro: m,
        anio_cobro: a,
        grupo_cuotas: grupoCuotas,
      })
    }

    const { data, error } = await supabase
      .from('gastos_tarjeta')
      .insert(registros)
      .select('*, etiquetas(*)')
    if (!error) {
      const del = data.filter(g => g.mes_cobro === mes && g.anio_cobro === anio)
      setGastos(prev => [...del, ...prev])
    }
    return { data, error }
  }

  const deleteGrupo = async (grupo_cuotas) => {
    const { error } = await supabase
      .from('gastos_tarjeta')
      .delete()
      .eq('grupo_cuotas', grupo_cuotas)
    if (!error) setGastos(prev => prev.filter(g => g.grupo_cuotas !== grupo_cuotas))
    return { error }
  }

  const deleteGasto = async (id) => {
    const { error } = await supabase.from('gastos_tarjeta').delete().eq('id', id)
    if (!error) setGastos(prev => prev.filter(g => g.id !== id))
    return { error }
  }

  return { gastos, loading, fetchGastos, createGastosTarjeta, deleteGrupo, deleteGasto }
}
