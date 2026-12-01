# Automatización CI/CD y Seguridad (`GitHub Actions`)

Este directorio contiene los workflows de automatización del repositorio `map-selector-baq`.

## Workflows configurados

| Archivo | Propósito | Disparadores |
| :--- | :--- | :--- |
| `.github/workflows/ci.yml` | TypeScript (`tsc --noEmit`), pruebas unitarias (`vitest run`) y verificación de build (`vite build`) con subida temporal de `dist/`. | `push` a `main`, `pull_request` a `main`, manual |
| `.github/workflows/cd.yml` | Despliegue en **Vercel** (`production` en `main`, `preview` en PRs del mismo repo) tras pasar `typecheck` + `test`. | `push` a `main`, `pull_request` a `main`, manual |
| `.github/workflows/security.yml` | Auditoría `npm audit --audit-level=high` y análisis estático **CodeQL** (`javascript-typescript`). | `push`, `pull_request`, lunes 08:00 UTC, manual |
| `.github/dependabot.yml` | PRs semanales agrupados para actualizar dependencias `npm` y acciones de GitHub. | Lunes 08:00 (`America/Bogota`) |

---

## Configuración obligatoria en GitHub (para que `cd.yml` despliegue en Vercel)

Ve a **GitHub → Repository → Settings → Secrets and variables → Actions** y registra:

### Secrets obligatorios (Vercel)
1. `VERCEL_TOKEN`: Token personal o de equipo generado en **Vercel → Account Settings → Tokens**.
2. `VERCEL_ORG_ID`: ID de tu organización o usuario (se obtiene ejecutando `npx vercel link` localmente y leyendo `.vercel/project.json`, campo `orgId`).
3. `VERCEL_PROJECT_ID`: ID del proyecto en Vercel (campo `projectId` en `.vercel/project.json`).

### Variables / Secrets de Supabase (`VITE_*`)
`src/config/supabase.ts` requiere `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en tiempo de compilación (`vite build`). El workflow `cd.yml` verifica automáticamente que existan en **alguno** de estos dos sitios antes de construir:
- En **Vercel** (Project Settings → Environment Variables para *Production* y *Preview*), **o**
- En **GitHub** (`VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` en Secrets o Variables).

> Si faltan en ambos sitios, `cd.yml` detiene el despliegue antes de publicar una app rota.

### Nota sobre CodeQL (`security.yml`)
El análisis con CodeQL funciona de forma gratuita en repositorios públicos. Si el repositorio es privado, requiere tener habilitado **GitHub Code Security / Advanced Security** en *Settings → Security → Code security*; de lo contrario ese job fallará de forma aislada sin bloquear `ci.yml` ni `cd.yml`.
