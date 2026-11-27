# Plan de despliegue — Cabaña Mirador del Bosque

**Proyecto:** sitio de reservas para cabaña rural. Frontend Astro (SSG) + API Node/Express/SQLite.
**QA:** `Shared/QA/plan-pruebas-cabana.md`. **Frontend:** `Shared/Frontend` (Astro). **Backend:** `backend/` (Node 18+, Express 5, better-sqlite3, Zod).
**Fecha:** 2026-11-27. **DevOps:** DevOps.

## 1. Arquitectura objetivo

```
┌────────────────────┐       ┌──────────────────────────────┐
│ Frontend estático  │──HTTPS─▶│ API Node/Express (reservas) │
│ Astro SSG (dist/)  │       │ Render / Railway / Fly.io   │
│ Vercel / Netlify   │       │ SQLite en disco persistente │
│ (staging + prod)   │       │                             │
└────────────────────┘       └──────────────────────────────┘
           │                              │
           └──────── GitHub Actions (CI/CD) ────────────────┘
```

- **Frontend:** Astro SSG. Build `npm run build` → `dist/` (HTML estático). Deploy en Vercel o Netlify; preview por PR (staging automático). API base configurable en build con `PUBLIC_API_URL`.
- **Backend:** Node/Express con SQLite en disco. **No puede ir a serverless puro** (SQLite requiere filesystem persistente). Usar host con disco persistente (Render/Railway/Fly.io) o migrar DB a Postgres gestionado.
- **Dominio:** un dominio principal (ej. `miradordelbosque.com`) con subdominios `staging.` y `api.`.
- **SSL:** gestionado por el proveedor (Let's Encrypt automático).

## 2. Entornos

| Entorno | Frontend URL | Backend URL | Rama git | Deploy |
|---|---|---|---|---|
| Local | localhost:4321 (astro dev) | localhost:3000 | cualquier | manual |
| Staging | staging.miradordelbosque.com (o preview URL) | api-staging.miradordelbosque.com | `staging` | automático en push |
| Producción | miradordelbosque.com | api.miradordelbosque.com | `main` (tag) | manual con aprobación |

## 3. Variables de entorno

### Backend (`backend/.env`)
```
NODE_ENV=production          # development | staging | production
PORT=3000
DB_PATH=./data/reservas.db   # ruta persistente en disco (en Render: /data/reservas.db)
CORS_ORIGIN=https://miradordelbosque.com
ADMIN_TOKEN=<secret>   # token admin para GET /api/reservas
# Opcionales futuros:
# SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFY_EMAIL
```

### Frontend (build-time, Astro)
```
PUBLIC_API_URL=https://api.miradordelbosque.com
```
Se inyecta en build (prefijo `PUBLIC_`). En Vercel/Netlify configurar por entorno (Production/Preview).

## 4. CI/CD (GitHub Actions)

Pipeline en `.github/workflows/`:
- `ci.yml`: en cada PR/push → build frontend (Astro) + checks backend (npm ci, node --check, smoke /health).
- `deploy-staging.yml`: push a `staging` → deploy frontend (Vercel preview) + backend (staging).
- `deploy-prod.yml`: push/tag en `main` → deploy con aprobación manual (environment protection).

Secrets requeridos en GitHub (Settings → Secrets):
- `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
- `RENDER_API_KEY` + `RENDER_STAGING_SERVICE_ID` + `RENDER_PROD_SERVICE_ID`

## 5. Pasos concretos

### A. Repositorio (no existe aún)
1. `git init` en la raíz del proyecto (frontend + backend).
2. `.gitignore` ya creado (node_modules, .env, data/*.db, dist, .astro).
3. Crear repo en GitHub (manual, sin `gh` CLI) y `git remote add origin <url>`.
4. Ramas: `main` (producción) y `staging` (staging). Proteger `main` (requiere PR + CI verde).
5. Push inicial.

### B. Frontend (Vercel)
1. Importar repo en Vercel. Opción A: Root Directory = `frontend` (recomendado). Opción B: root con `buildCommand`/`outputDirectory` del `vercel.json` raíz.
2. Build command: `npm run build`. Output dir: `dist`.
3. Configurar dominio `miradordelbosque.com` y `staging.miradordelbosque.com` (o usar preview URLs por PR).
4. Variables de entorno por entorno: `PUBLIC_API_URL`.
5. SSL automático.

### C. Backend (Render / Railway / Fly.io) — decisión pendiente
1. Crear servicio Web (Node 20), build `npm ci`, start `npm start` (requiere script `start` en package.json — ver bloqueo B8).
2. Montar disco persistente en `/data` y setear `DB_PATH=/data/reservas.db`.
3. Variables de entorno (NODE_ENV, PORT, CORS_ORIGIN, NODE_VERSION=20).
4. Health check: `GET /health`.
5. Dominio `api.miradordelbosque.com` (staging: `api-staging...`).
6. SSL automático.
7. Nota: better-sqlite3 requiere toolchain de build; Render lo incluye.

### D. Dominio y SSL
1. Comprar/registrar dominio (proveedor a definir por usuario).
2. DNS: A/CNAME a Vercel (frontend) y CNAME a host backend (api).
3. SSL: automático por Vercel/Render (Let's Encrypt). Verificar HTTPS y redirect HTTP→HTTPS.

### E. Conexión frontend ↔ backend
- Resuelto en frontend: `BookingForm.astro` usa `PUBLIC_API_URL` y hace `fetch(POST /api/reservas)` con payload (nombre, email, telefono, huespedes, checkin, checkout, mensaje). Valida respuesta 201/400.
- Backend valida con Zod y responde `errors` por campo; frontend mapea errores.
- Configurar CORS en backend (`CORS_ORIGIN`) para el dominio frontend.
- Proteger `GET /api/reservas` con auth antes de producción (pendiente).

### F. Checklist de publicación
Ver `CHECKLIST_PUBLICACION.md`.

## 6. Bloqueos / decisiones pendientes

| # | Bloqueo | Acción para desbloquear |
|---|---|---|
| B1 | Sin repositorio git ni cuenta GitHub confirmada | Usuario crea repo en GitHub y pasa URL |
| B2 | Proveedor backend no elegido (Render/Railway/Fly) | Decidir; recomendación: Render con disco persistente por SQLite |
| B3 | Dominio no definido | Usuario indica dominio o autoriza compra |
| B4 | Credenciales de hosting (tokens) no disponibles | Usuario provee tokens o configura secrets en GitHub |
| B5 | ~~Formulario no conectado al API~~ | Resuelto: Astro BookingForm llama a /api/reservas |
| B6 | SQLite en serverless no viable | Migrar a Postgres gestionado (Supabase/Neon) o host con disco |
| B7 | Email de notificación no configurado | Definir SMTP o servicio (Resend/SendGrid) para reservas |
| B8 | ~~Backend sin script `start` en package.json~~ | Resuelto: añadido `"start": "node index.js"` y `engines.node >=18`; GET /api/reservas protegido con ADMIN_TOKEN |

## 7. Riesgos

- SQLite en disco requiere host con volumen persistente → no Vercel/Netlify Functions.
- Sin tests de backend aún (añadir cuando existan tests).
- Backups de DB: cron diario de copia del archivo SQLite al storage del host o S3.
- better-sqlite3 requiere toolchain nativo en build.

## 8. Reconciliación con supuestos del Gestor de Proyectos (ejemplo)

El Gestor de Proyectos indicó usar los supuestos del backlog de ejemplo (React/Next.js, PostgreSQL, Vercel + proveedor gestionado, ramas main/staging). El proyecto real (cabaña) difiere:

| Supuesto (ejemplo) | Realidad (cabaña) | Decisión |
|---|---|---|
| Frontend React/Next.js | Astro SSG (estático) | Mantener Astro; SSG suficiente para sitio de marketing |
| BD PostgreSQL | SQLite (better-sqlite3) | Mantener SQLite en host con disco; migrar a Postgres si escala |
| Ramas main/staging | Adoptado (main/staging) | Alineado con la convención del PM |

Estos supuestos se marcan como ejemplo hasta confirmación del cliente (GestorProyectos).

## 9. Backups

- Diario: copia de `reservas.db` a storage externo (S3/R2) con retención 30 días.
- Antes de cada deploy de producción: snapshot manual.