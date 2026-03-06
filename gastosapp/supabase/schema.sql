-- GastosApp Schema
-- Run in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================
-- ETIQUETAS
-- ============================================================
create table if not exists etiquetas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  bg_color text not null,
  font_color text not null,
  bold boolean default false,
  emoji text,
  categoria text check (categoria in ('transporte', 'comida', 'servicios', 'finanzas', 'otros')),
  clearbit_domain text,
  created_at timestamptz default now()
);

-- ============================================================
-- GASTOS DIARIOS
-- ============================================================
create table if not exists gastos_diarios (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  detalle text not null,
  monto numeric not null,
  billetera text not null,
  etiqueta_id uuid references etiquetas(id) on delete set null,
  aclaracion text,
  mes int generated always as (extract(month from fecha)::int) stored,
  anio int generated always as (extract(year from fecha)::int) stored,
  created_at timestamptz default now()
);

-- ============================================================
-- GASTOS TARJETA
-- ============================================================
create table if not exists gastos_tarjeta (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  detalle text not null,
  monto_cuota numeric not null,
  monto_total numeric not null,
  tarjeta text not null,
  cuota_actual int default 1,
  cuota_total int default 1,
  etiqueta_id uuid references etiquetas(id) on delete set null,
  mes_cobro int not null,
  anio_cobro int not null,
  grupo_cuotas uuid default gen_random_uuid(),
  created_at timestamptz default now()
);

-- ============================================================
-- TARJETAS CONFIG
-- ============================================================
create table if not exists tarjetas_config (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  label text not null,
  fecha_cierre int not null,
  fecha_vencimiento int not null,
  bg_color text,
  font_color text
);

-- ============================================================
-- GASTOS FIJOS
-- ============================================================
create table if not exists gastos_fijos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  monto numeric,
  monto_usd numeric,
  medio_pago text not null,
  etiqueta_id uuid references etiquetas(id) on delete set null,
  nota text,
  activo boolean default true
);

-- ============================================================
-- GASTOS FIJOS PAGOS
-- ============================================================
create table if not exists gastos_fijos_pagos (
  id uuid primary key default gen_random_uuid(),
  gasto_fijo_id uuid references gastos_fijos(id) on delete cascade,
  mes int not null,
  anio int not null,
  pagado boolean default false,
  fecha_pago date,
  unique(gasto_fijo_id, mes, anio)
);

-- ============================================================
-- MOVIMIENTOS USD
-- ============================================================
create table if not exists movimientos_usd (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  detalle text not null,
  monto numeric not null,
  billetera text not null,
  tipo_moneda text default 'USD' check (tipo_moneda in ('USD', 'USDT', 'USDC')),
  nota text,
  created_at timestamptz default now()
);

-- ============================================================
-- CRYPTO PORTFOLIO
-- ============================================================
create table if not exists crypto_portfolio (
  id uuid primary key default gen_random_uuid(),
  asset text not null,
  cantidad numeric not null,
  billetera text not null,
  updated_at timestamptz default now(),
  unique(asset, billetera)
);
