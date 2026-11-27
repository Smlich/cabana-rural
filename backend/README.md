# Backend - Solicitudes de reserva (Cabaña rural)

## Stack
- Node.js 18+
- Express 4
- SQLite (better-sqlite3)
- Validación con Zod

## Instalación local
```bash
cd backend
npm install
cp .env.example .env
npm start
```

## Endpoints

### POST /api/reservas
Recibe una solicitud de reserva.

**Body (JSON):**
```json
{
  "nombre": "Juan Pérez",
  "email": "juan@example.com",
  "telefono": "+54 9 11 5555-0000",
  "huespedes": 2,
  "checkin": "2026-12-20",
  "checkout": "2026-12-25",
  "mensaje": "Somos 2 adultos y 1 niño."
}
```

**Respuesta 201:**
```json
{ "ok": true, "id": 1, "message": "Solicitud de reserva recibida correctamente" }
```

**Respuesta 400 (validación):**
```json
{ "ok": false, "errors": { "email": ["Email inválido"] } }
```

### GET /api/reservas
Lista todas las reservas (admin). Protegido: requiere `Authorization: Bearer <ADMIN_TOKEN>` o header `X-Admin-Token: <ADMIN_TOKEN>`. Si `ADMIN_TOKEN` no está definido, en producción responde 503; en desarrollo permite acceso con aviso.

### GET /health
Health check.

## Despliegue (DevOps)
- Requiere Node.js 18+ y build tools para better-sqlite3 (o usar Docker).
- Variables de entorno: PORT, NODE_ENV.
- Persistencia: archivo `reservas.db` en el directorio de trabajo (montar volumen en contenedor).
- CORS abierto; restringir origen en producción al dominio del frontend.

## Notas
- La validación asegura fechas YYYY-MM-DD y que salida > entrada.
- No se envía email de confirmación automáticamente (pendiente integración con servicio SMTP o proveedor de email).
- Proteger GET /api/reservas con auth antes de producción.
