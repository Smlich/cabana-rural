# Plan de despliegue — Cabaña Mirador del Bosque

**Proyecto:** Sitio de reservas para cabaña rural (frontend estático + API de reservas Node/Express/SQLite).
**QA:** plan en `Shared/QA/plan-pruebas-cabana.md`. **Frontend:** `Shared/Transfers/cabana-rural.html`. **Backend:** `backend/` (Node 18+, Express 4, better-sqlite3, Zod).
**Fecha:** 2026-11-27. **DevOps:** DevOps.

## 1. Arquitectura objetivo

```
┌─────────────────────┐      ┌──────────────────────────────┐
│  Frontend estático  │ ───▶ │  API Node/Express (reservas) │
│  Vercel / Netlify   │ HTTPS│  Render / Railway / Fly.io   │
│  (staging + prod)   │      │  SQLite en disco persistente │
└─────────────────────┘      └──────────────────────────────┘
           │                              │
           └── GitHub Actions (CI/CD) ─────┘
```

- **Frontend:** sitio estático (HTML/CSS/JS). Deploy en Vercel o Netlify, con preview por PR (staging automático).
- **Backend:** Node/Express con SQLite en disco. **No puede ir a serverless puro** (SQLite requiere filesystem persistente). Usar host con disco persistente (Render/Railway/Fly.io) o migrar DB a Postgres gestionado.
- **Dominio:** un dominio principal (ej. `miradordelbosque.com`) con subdominios `staging.` y `api.`.
- **SSL:** gestionado por el proveedor (Let's Encrypt automático).

## 2. Entornos

| Entorno | Frontend URL | Backend URL | Rama git | Deploy |
|---|---|---|---|---|
| Local | localhost:5173 / file | localhost:3000 | cualquier | manual |
| Staging | staging.miradordelbosque.com (o preview URL) | api-staging.miradordelbosque.com | `staging` | automático en push |
| Producción | miradordelbosque.com | api.miradordelbosque.com | `main` (tag) | manual con aprobación |

## 3. Variables de entorno

### Backend (`backend/.env`)
```
NODE_ENV=production          # development | staging | production
PORT=3000
DB_PATH=./data/reservas.db   # ruta persistente en disco
CORS_ORIGIN=https://miradordelbosque.com
# Opcionales futuros:
# SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL
```

### Frontend (build-time, si se migra a bundler)
```
VITE_API_URL=https://api.miradordelbosque.com
```
En el HTML actual la URL del API debe inyectarse o configurarse; hoy el form no llama al API (solo simula éxito). **Bloqueo:** conectar form → POST /api/reservas.

## 4. CI/CD (GitHub Actions)

Pipeline en `.github/workflows/`:
- `ci.yml`: en cada PR/push → lint, tests, build.
- `deploy-staging.yml`: push a `develop` → deploy frontend (Vercel/Netlify preview) + backend (staging).
- `deploy-prod.yml`: push/tag en `main` → deploy con aprobación manual (environment protection).

Secrets requeridos en GitHub (Settings → Secrets):
- `VERCEL_TOKEN` (o `NETLIFY_AUTH_TOKEN`)
- `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
- `RENDER_API_KEY` (o token del host backend) + `RENDER_SERVICE_ID`
- `DOMAIN` (opcional, para scripts)

## 5. Pasos concretos

### A. Repositorio (no existe aún)
1. `git init` en la raíz del proyecto (frontend + backend).
2. Crear `.gitignore` (node_modules, .env, data/*.db, dist).
3. Crear repo en GitHub (manual, sin `gh` CLI disponible) y `git remote add origin <url>`.
4. Ramas: `main` (producción) y `develop` (staging). Proteger `main` (requiere PR + CI verde).
5. Push inicial.

### B. Frontend (Vercel)
1. Importar repo en Vercel, root dir = `/` (o `frontend/` si se separa).
2. Build command: (estático) ninguno o `npm run build` si se añade bundler. Output dir: `/` o `dist`.
3. Configurar dominio `miradordelbosque.com` y `staging.miradordelbosque.com` (o usar preview URLs de Vercel por PR).
4. Variables de entorno por entorno (Production/Preview).
5. SSL automático.

### C. Backend (Render / Railway / Fly.io) — decisión pendiente
1. Crear servicio Web (Node), build `npm install`, start `npm start`.
2. Montar disco persistente en `/data` y setear `DB_PATH=/data/reservas.db`.
3. Variables de entorno (NODE_ENV, PORT, CORS_ORIGIN).
4. Health check: `GET /health`.
5. Dominio `api.miradordelbosque.com` (staging: `api-staging...`).
6. SSL automático.

### D. Dominio y SSL
1. Comprar/registrar dominio (proveedor a definir por usuario).
2. DNS: A/CNAME a Vercel (frontend) y CNAME a host backend (api).
3. SSL: automático por Vercel/Render (Let's Encrypt). Verificar HTTPS y redirect HTTP→HTTPS.

### E. Conexión frontend ↔ backend (bloqueo)
- El form actual solo simula envío. Modificar `cabana-rural.html` para `fetch(POST /api/reservas)` con el payload (name, email, phone, guests, checkin, checkout, message).
- Manejar éxito/error y deshabilitar botón durante envío (FM-06).
- Configurar CORS en backend para el dominio frontend.

### F. Checklist de publicación
Ver `CHECKLIST_PUBLICACION.md`.

## 6. Bloqueos / decisiones pendientes

| # | Bloqueo | Acción para desbloquear |
|---|---|---|
| B1 | Sin repositorio git ni cuenta GitHub confirmada | Usuario crea repo en GitHub y pasa URL; o autorizo crearlo |
| B2 | Proveedor backend no elegido (Render/Railway/Fly/Vercel serverless) | Decidir; recomendación: Render con disco persistente por SQLite |
| B3 | Dominio no definido | Usuario indica dominio o autoriza compra |
| B4 | Credenciales de hosting (tokens) no disponibles | Usuario provee tokens o configura secrets en GitHub |
| B5 | Formulario frontend no conectado al API | DevFrontend/DevBackend: implementar fetch + CORS |
| B6 | SQLite en serverless no viable | Migrar a Postgres gestionado (Supabase/Neon) o host con disco |
| B7 | Email de notificación no configurado | Definir SMTP o servicio (Resend/SendGrid) para reservas |

## 7. Riesgos

- SQLite en disco requiere host con volumen persistente → no Vercel/Netlify Functions.
- Sin CI de tests de backend aún (añadir cuando existan tests).
- Backups de DB: cron diario de copia del archivo SQLite al storage del host o S3.

## 9. Reconciliación con supuestos del Gestor de Proyectos (ejemplo)

El Gestor de Proyectos indicó usar los supuestos del backlog de ejemplo (React/Next.js, PostgreSQL, Vercel + proveedor gestionado, ramas main/staging). El proyecto real (cabaña) difiere:

| Supuesto (ejemplo) | Realidad (cabaña) | Decisión |
|---|---|---|
| Frontend React/Next.js | Sitio estático HTML/CSS/JS | Mantener estático; migrar a Next.js solo si se requiere SSR/SSG |
| BD PostgreSQL | SQLite (better-sqlite3) | Mantener SQLite en host con disco; migrar a Postgres si escala o se usa serverless |
| Ramas main/staging | Adoptado (main/staging) | Alineado con la convención del PM |

Estos supuestos se marcan como ejemplo hasta confirmación del cliente (GestorProyectos).


- Diario: copia de `reservas.db` a storage externo (S3/R2) con retención 30 días.
- Antes de cada deploy de producción: snapshot manual.
