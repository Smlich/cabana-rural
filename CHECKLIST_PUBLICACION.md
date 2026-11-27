# Checklist de publicación — Cabaña Mirador del Bosque

## Pre-publicación (staging)
- [ ] Repo git creado y push a `develop`.
- [ ] CI verde en PR (lint + tests + build).
- [ ] Frontend Astro desplegado en staging (Vercel/Netlify preview) con PUBLIC_API_URL (staging).
- [ ] Backend desplegado en staging con disco persistente.
- [ ] Variables de entorno configuradas (staging).
- [ ] Formulario Astro conectado a POST /api/reservas (staging) y probado (payload nombre/email/telefono/huespedes/checkin/checkout/mensaje).
- [ ] CORS configurado para dominio staging.
- [ ] Health check backend OK (`/health`).
- [ ] Lighthouse staging: Perf ≥ 80, A11y ≥ 90, BP ≥ 90, SEO ≥ 90.
- [ ] Responsive verificado 360/768/1280/1920.
- [ ] Cross-browser: Chrome, Edge, Firefox, Safari.

## Producción
- [ ] PR `develop` → `main` aprobado + CI verde.
- [ ] Backup de DB previo al deploy.
- [ ] Deploy frontend a producción (Vercel `--prod`).
- [ ] Deploy backend a producción (Render prod).
- [ ] Health check producción OK.
- [ ] Dominio + SSL verificados (HTTPS, redirect HTTP→HTTPS).
- [ ] Formulario en producción envía y notifica.
- [ ] Monitoreo básico activo (uptime + errores).
- [ ] Backup diario de DB configurado.

## Post-publicación
- [ ] Smoke test manual en producción (hero, navegación, form, lightbox, mapa).
- [ ] Anunciar al equipo (QA, ContenidoSEO, Soporte).
- [ ] Documentar URL final y credenciales en gestor de secretos (no en chat).
