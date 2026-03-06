-- GastosApp Seed Data
-- Run AFTER schema.sql

-- ============================================================
-- ETIQUETAS
-- ============================================================
INSERT INTO etiquetas (nombre, bg_color, font_color, bold, emoji, categoria, clearbit_domain) VALUES
('YouTube', '#FF0000', '#FFFFFF', true, null, 'servicios', 'youtube.com'),
('Spotify', '#1ED760', '#FFFFFF', true, null, 'servicios', 'spotify.com'),
('CABJ', '#0000FF', '#FBBC04', true, null, 'otros', null),
('AVVA', '#C2E7FF', '#1155CC', true, null, 'otros', null),
('Sportclub', '#000000', '#FFFFFF', true, null, 'servicios', null),
('iCloud', '#D9D9D9', '#000000', false, null, 'servicios', 'apple.com'),
('ARCA', '#242C4F', '#FFFFFF', true, null, 'finanzas', 'arca.gob.ar'),
('envato.elements', '#6ABC37', '#FFFFFF', true, null, 'servicios', 'elements.envato.com'),
('Santander', '#FF0000', '#FFFFFF', true, null, 'finanzas', 'santander.com.ar'),
('Uber', '#000000', '#FFFFFF', false, null, 'transporte', 'uber.com'),
('Subte', '#F6CF20', '#000000', true, '🚇', 'transporte', null),
('Emova', '#370A69', '#FFFFFF', true, null, 'transporte', null),
('Xbox Game Pass', '#0F7A0F', '#FFFFFF', false, null, 'servicios', 'xbox.com'),
('farmacity', '#FFFFFF', '#EF7603', true, '✚', 'otros', null),
('AXION', '#A8036E', '#FFFFFF', true, null, 'transporte', 'axionenergy.com'),
('PedidosYa', '#FF0000', '#FFFFFF', true, null, 'comida', 'pedidosya.com'),
('STEAM', '#073763', '#D9D9D9', true, null, 'servicios', 'steampowered.com'),
('SUBE', '#000000', '#FFFFFF', true, '⬆️', 'transporte', null),
('Bad Bunny', '#FFFF00', '#000000', true, '🌴', 'otros', null),
('Burger King', '#F4ECDE', '#562A1C', false, '🍔', 'comida', 'burgerking.com'),
('coloniaexpress', '#FFFFFF', '#000000', true, null, 'transporte', 'coloniaexpress.com'),
('flybondi', '#FFFFFF', '#EF7603', false, null, 'transporte', 'flybondi.com'),
('McDonald''s', '#D52B1E', '#FAB41E', true, null, 'comida', 'mcdonalds.com'),
('YPF', '#0070B8', '#FFFFFF', true, null, 'transporte', 'ypf.com'),
('$ cash', '#D9EAD3', '#000000', false, '💵', 'finanzas', null),
('Posicionarte', '#1155CC', '#FFFFFF', false, null, 'otros', null),
('mercadopago', '#02C9FF', '#FFFFFF', true, null, 'finanzas', 'mercadopago.com.ar'),
('mercadocredito', '#FFFFFF', '#02C9FF', true, null, 'finanzas', 'mercadopago.com.ar'),
('mercadolibre', '#FFE600', '#353273', true, null, 'finanzas', 'mercadolibre.com.ar'),
('Prex', '#5B19AE', '#FFFFFF', true, null, 'finanzas', 'prex.com.uy'),
('Lemon', '#000000', '#00FF00', true, null, 'finanzas', 'lemon.me'),
('belo', '#5619D3', '#FFFFFF', true, null, 'finanzas', 'belo.app'),
('Metamask', '#FD550A', '#FFFFFF', true, null, 'finanzas', 'metamask.io'),
('munn', '#6D9EEB', '#FFFFFF', true, null, 'finanzas', 'munn.la'),
('PayPal', '#FFFFFF', '#003087', false, null, 'finanzas', 'paypal.com'),
('BINANCE', '#FBBC04', '#000000', true, null, 'finanzas', 'binance.com'),
('HSBC', '#FF0000', '#FFFFFF', true, null, 'finanzas', 'hsbc.com.ar'),
('Astropay', '#053535', '#FFFFFF', true, null, 'finanzas', 'astropay.com'),
('U$D cash', '#D9EAD3', '#000000', false, '💲', 'finanzas', null),
('OSDE', '#FFFFFF', '#0033A0', true, null, 'servicios', 'osde.com.ar');

-- ============================================================
-- TARJETAS CONFIG
-- ============================================================
INSERT INTO tarjetas_config (nombre, label, fecha_cierre, fecha_vencimiento, bg_color, font_color) VALUES
('visa_santander', 'Visa Santander', 26, 8, '#CC0000', '#FFFFFF'),
('mastercard_bbva', 'Mastercard BBVA', 19, 1, '#1A1F71', '#FFFFFF'),
('visa_bbva', 'Visa BBVA', 26, 9, '#004B87', '#FFFFFF'),
('amex', 'American Express', 29, 8, '#007BC1', '#FFFFFF');

-- ============================================================
-- GASTOS FIJOS
-- ============================================================
INSERT INTO gastos_fijos (nombre, monto, monto_usd, medio_pago, nota, etiqueta_id) VALUES
('YouTube', null, 4.75, 'visa_bbva', null, (SELECT id FROM etiquetas WHERE nombre = 'YouTube')),
('Spotify', null, 2.33, 'visa_bbva', null, (SELECT id FROM etiquetas WHERE nombre = 'Spotify')),
('CABJ', 38000, null, 'mastercard_bbva', null, (SELECT id FROM etiquetas WHERE nombre = 'CABJ')),
('AVVA', 85000, null, 'transferencia', 'No Pagado', (SELECT id FROM etiquetas WHERE nombre = 'AVVA')),
('Sportclub', null, null, 'mastercard_bbva', null, (SELECT id FROM etiquetas WHERE nombre = 'Sportclub')),
('OSDE', 162230.69, null, 'amex', null, (SELECT id FROM etiquetas WHERE nombre = 'OSDE')),
('iCloud', null, 9.99, 'externo', 'Paga Dios', (SELECT id FROM etiquetas WHERE nombre = 'iCloud')),
('ARCA / Monotributo', 56501.85, null, 'mercadopago', '20 de cada mes', (SELECT id FROM etiquetas WHERE nombre = 'ARCA'));
