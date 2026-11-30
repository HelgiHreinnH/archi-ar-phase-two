# Felles AR (Archi AR)

WebAR presentation platform for architects and interior designers. Upload a 3D
model from Rhino, print a marker, share an AR experience with a client over a QR
code — no native app required.

Three modes: **Tabletop** (QR flat, model on the table), **Wall** (QR mounted
vertically), **Spatial** (multi-marker triangulation at 1:1 in the real space).

## Stack
Vite · React 18 · TypeScript · Tailwind · shadcn/Radix · 8th Wall engine binary
1.0.0 (every mode) · Three.js · Google Model Viewer · Supabase · Netlify.

MindAR was the earlier tracking engine; it was archived on 18 Nov 2026 — see
`archive/mindar/README.md`.

## Local development

Requires Node 20 (matching CI and Netlify — `nvm use 20`).

```sh
git clone https://github.com/HelgiHreinnH/archi-ar-phase-two.git
cd archi-ar-phase-two
cp .env.example .env.local   # fill in the Supabase values
npm install
npm run dev
```

`.npmrc` carries the install flag this project needs (`legacy-peer-deps` for the
three/model-viewer peer conflict). Don't override it ad hoc.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on :8080 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest, single run |
| `npm run lint` | ESLint |
| `npm run build` | Production build to `dist/` |

## Deployment
`main` deploys to [ar.felles.dk](https://ar.felles.dk) via
Netlify. Pull requests get deploy previews. Build settings live in `netlify.toml`.

See `CLAUDE.md` for the working rules and `MIGRATION.md` for the Supabase
migration runbook.

## Documentation
Project documentation (specs, decisions, audits, session notes) lives in Notion:
[Felles AR (Archi AR) - Project](https://app.notion.com/p/2c03395b0b4981c1ae68c6753ec21aae).
