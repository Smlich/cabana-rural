require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { z } = require('zod');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'reservas.db');
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const IS_PROD = process.env.NODE_ENV === 'production';

// Middleware de autenticación para rutas admin (GET /api/reservas)
function requireAdmin(req, res, next) {
  if (!ADMIN_TOKEN) {
    if (IS_PROD) {
      return res.status(503).json({ ok: false, message: 'Admin auth no configurado (ADMIN_TOKEN faltante)' });
    }
    // En desarrollo permitimos sin token, con aviso una sola vez.
    if (!requireAdmin._warned) {
      console.warn('[WARN] ADMIN_TOKEN no definido: GET /api/reservas sin protección (solo dev).');
      requireAdmin._warned = true;
    }
    return next();
  }
  const header = req.headers.authorization || '';
  const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const token = bearer || req.headers['x-admin-token'];
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ ok: false, message: 'No autorizado' });
  }
  next();
}

// Middleware
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',').map(s => s.trim()) }));
app.use(express.json());

// SQLite setup
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS reservas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL,
    telefono TEXT,
    huespedes INTEGER NOT NULL,
    checkin TEXT NOT NULL,
    checkout TEXT NOT NULL,
    mensaje TEXT,
    creado_en TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Validation schema (alineado con frontend cabana-rural.html)
const reservaSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  email: z.string().email('Email inválido'),
  telefono: z.string().max(30).optional().default(''),
  huespedes: z.coerce.number().int().min(1).max(10),
  checkin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de check-in inválida (YYYY-MM-DD)'),
  checkout: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de check-out inválida (YYYY-MM-DD)'),
  mensaje: z.string().max(500).optional().default(''),
}).refine((data) => {
  const entrada = new Date(data.checkin);
  const salida = new Date(data.checkout);
  return salida > entrada;
}, { message: 'El check-out debe ser posterior al check-in', path: ['checkout'] });

// POST /api/reservas
app.post('/api/reservas', (req, res) => {
  const parsed = reservaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      ok: false,
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { nombre, email, telefono, huespedes, checkin, checkout, mensaje } = parsed.data;

  try {
    const stmt = db.prepare(
      'INSERT INTO reservas (nombre, email, telefono, huespedes, checkin, checkout, mensaje) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const info = stmt.run(nombre, email, telefono, huespedes, checkin, checkout, mensaje);
    res.status(201).json({
      ok: true,
      id: info.lastInsertRowid,
      message: 'Solicitud de reserva recibida correctamente',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: 'Error al guardar la reserva' });
  }
});

// GET /api/reservas (admin) - protegido con auth
app.get('/api/reservas', requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM reservas ORDER BY creado_en DESC').all();
  res.json({ ok: true, reservas: rows });
});

// Health check
app.get('/health', (req, res) => res.json({ ok: true, status: 'up' }));

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
