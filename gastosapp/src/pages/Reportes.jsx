import { useState, useEffect, useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line,
} from 'recharts'
import { SkeletonCard } from '../components/shared/Skeleton'
import { formatARS, MESES } from '../lib/utils'
import { supabase } from '../lib/supabaseClient'

const CATEGORIA_COLORS = {
  transporte: '#6366F1',
  comida: '#F59E0B',
  servicios: '#10B981',
  finanzas: '#3B82F6',
  otros: '#8B5CF6',
}

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl px-3 py-2 shadow-lg text-xs">
      <p className="font-medium text-neutral-800 dark:text-neutral-200">{payload[0].name}</p>
      <p className="text-neutral-600 dark:text-neutral-400">{formatARS(Math.abs(payload[0].value))}</p>
    </div>
  )
}

export default function Reportes() {
  const now = new Date()
  const [mes, setMes] = useState(now.getMonth() + 1)
  const [anio, setAnio] = useState(now.getFullYear())
  const [gastos, setGastos] = useState([])
  const [historico, setHistorico] = useState([])
  const [loading, setLoading] = useState(true)

  const prevMonth = () => mes === 1 ? (setMes(12), setAnio(anio - 1)) : setMes(mes - 1)
  const nextMonth = () => mes === 12 ? (setMes(1), setAnio(anio + 1)) : setMes(mes + 1)

  useEffect(() => {
    const fetch = async () => {
      setLoading(true)
      const [{ data: gastosData }, { data: historico12 }] = await Promise.all([
        supabase.from('gastos_diarios').select('*, etiquetas(*)').eq('mes', mes).eq('anio', anio),
        supabase.from('gastos_diarios').select('monto, mes, anio').order('anio').order('mes'),
      ])
      setGastos(gastosData || [])
      setHistorico(historico12 || [])
      setLoading(false)
    }
    fetch()
  }, [mes, anio])

  // Dona: egresos por categoría
  const donaCat = useMemo(() => {
    const map = {}
    for (const g of gastos) {
      if (g.monto >= 0) continue
      const cat = g.etiquetas?.categoria || 'otros'
      if (!map[cat]) map[cat] = 0
      map[cat] += Math.abs(g.monto)
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [gastos])

  // Top 10 etiquetas
  const topEtiquetas = useMemo(() => {
    const map = {}
    for (const g of gastos) {
      if (g.monto >= 0) continue
      const nombre = g.etiquetas?.nombre || 'Sin etiqueta'
      if (!map[nombre]) map[nombre] = 0
      map[nombre] += Math.abs(g.monto)
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([nombre, total]) => ({ nombre, total }))
  }, [gastos])

  // Línea de tiempo: últimos 12 meses egresos
  const lineData = useMemo(() => {
    const map = {}
    for (const g of historico) {
      const key = `${g.anio}-${String(g.mes).padStart(2, '0')}`
      if (!map[key]) map[key] = { key, egresos: 0, ingresos: 0 }
      if (g.monto < 0) map[key].egresos += Math.abs(g.monto)
      else map[key].ingresos += g.monto
    }
    return Object.values(map)
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-12)
      .map(d => ({ ...d, label: MESES[parseInt(d.key.split('-')[1]) - 1].slice(0, 3) + ' ' + d.key.split('-')[0].slice(2) }))
  }, [historico])

  // Comparación 6 meses
  const barData6 = lineData.slice(-6)

  // Saldo por billetera del mes
  const walletData = useMemo(() => {
    const map = {}
    for (const g of gastos) {
      if (!map[g.billetera]) map[g.billetera] = 0
      map[g.billetera] += g.monto
    }
    return Object.entries(map)
      .sort((a, b) => a[1] - b[1])
      .map(([billetera, neto]) => ({ billetera, neto }))
  }, [gastos])

  const sectionClass = "bg-white dark:bg-neutral-900 rounded-2xl p-4 border border-neutral-200 dark:border-neutral-800 space-y-3"

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Reportes</h1>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"><ChevronLeft size={18} className="text-neutral-600 dark:text-neutral-400" /></button>
          <span className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 min-w-[130px] text-center">{MESES[mes - 1]} {anio}</span>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"><ChevronRight size={18} className="text-neutral-600 dark:text-neutral-400" /></button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</div>
      ) : (
        <>
          {/* Dona categorías */}
          <div className={sectionClass}>
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Egresos por categoría</h2>
            {donaCat.length === 0 ? (
              <p className="text-sm text-neutral-400 py-4 text-center">Sin datos</p>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={donaCat} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value">
                      {donaCat.map((entry, i) => (
                        <Cell key={i} fill={CATEGORIA_COLORS[entry.name] || '#94A3B8'} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2 min-w-[140px]">
                  {donaCat.map(d => (
                    <div key={d.name} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: CATEGORIA_COLORS[d.name] || '#94A3B8' }} />
                      <span className="text-xs text-neutral-600 dark:text-neutral-400 capitalize">{d.name}</span>
                      <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200 ml-auto">{formatARS(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Top 10 etiquetas */}
          <div className={sectionClass}>
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Top 10 etiquetas</h2>
            {topEtiquetas.length === 0 ? (
              <p className="text-sm text-neutral-400 py-4 text-center">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={topEtiquetas} layout="vertical" margin={{ left: 80, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="nombre" tick={{ fontSize: 11, fill: '#6B7280' }} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total" fill="#4F46E5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Línea egresos 12 meses */}
          <div className={sectionClass}>
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Egresos últimos 12 meses</h2>
            {lineData.length < 2 ? (
              <p className="text-sm text-neutral-400 py-4 text-center">Pocos datos disponibles</p>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={lineData} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} width={60} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="egresos" stroke="#EF4444" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Barras agrupadas 6 meses */}
          <div className={sectionClass}>
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Ingresos vs Egresos (6 meses)</h2>
            {barData6.length < 2 ? (
              <p className="text-sm text-neutral-400 py-4 text-center">Pocos datos disponibles</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData6} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} width={60} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="ingresos" fill="#22C55E" radius={[3, 3, 0, 0]} name="Ingresos" />
                  <Bar dataKey="egresos" fill="#EF4444" radius={[3, 3, 0, 0]} name="Egresos" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Saldo por billetera */}
          <div className={sectionClass}>
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">Saldo por billetera</h2>
            {walletData.length === 0 ? (
              <p className="text-sm text-neutral-400 py-4 text-center">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height={Math.max(120, walletData.length * 36)}>
                <BarChart data={walletData} layout="vertical" margin={{ left: 80, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="billetera" tick={{ fontSize: 11, fill: '#6B7280' }} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="neto" radius={[0, 4, 4, 0]}>
                    {walletData.map((entry, i) => (
                      <Cell key={i} fill={entry.neto >= 0 ? '#22C55E' : '#EF4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
    </div>
  )
}
