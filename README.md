# KLYXORA

Real-time messaging, voice & video calls, live friend map, 3D themes, and discoverable Easter eggs — powered by a Node.js/Express server with PWA support and admin-verified source export.

## Project Structure

- `server.ts` — Express server serving static assets, `/api/health`, and admin-verified `/api/download-zip`
- `public/index.html` — Main KLYXORA web app
- `public/kx-smooth-3d.css` & `public/kx-smooth-3d.js` — GPU-composited smooth 3D transitions & parallax
- `public/kx-easter-eggs.js` — 18 discoverable Easter eggs & Secret Codex tracker
- `public/vendor/gsap.min.js` — Bundled local GSAP library
- `public/manifest.json`, `public/sw.js`, `public/icons/` — PWA manifest, service worker, and icons
- `src/` — TypeScript utilities, themes, React components, and unit tests
- `.github/workflows/ci.yml` — GitHub Actions workflow (type check, tests, and production build)
- `.github/workflows/pages.yml` — GitHub Pages deployment workflow (deploys `public/` with `.nojekyll` and `404.html`)

## GitHub Pages Deployment (`klyxora.space`)

1. Push this repository to GitHub on the `main` branch.
2. In your repository settings, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. Under **Custom domain**, enter `klyxora.space`, click **Save**, and enable **Enforce HTTPS**. (`CNAME` is already included in both the repo root and `public/`.)
4. The **Deploy to GitHub Pages** workflow runs automatically on every push to `main` (and can also be triggered manually from the **Actions** tab).

All asset, manifest, and service worker paths use relative URLs so the app works on both custom domains and project subpaths (`https://<user>.github.io/<repo>/`). Note that the admin-only `/api/download-zip` endpoint requires the Node.js server and is not available on static GitHub Pages hosting.

## Requirements

- Node.js 20+ (CI uses Node.js 22)
- npm

## Environment Variables

Copy `.env.example` to `.env` if you want to override defaults:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `PORT` | Server port (defaults to `3000`) |
| `SUPABASE_URL` / `VITE_SUPABASE_URL` | Supabase project HTTPS URL |
| `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` | Supabase publishable anon key |
| `GEMINI_API_KEY` | Optional server-side Gemini API key |

## Quick Start

```bash
npm install
npm run dev
```

The server listens on `http://localhost:3000`.

## Scripts

- `npm run dev` — Start the Express server in development via `tsx`
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run unit tests (`src/utils/formatting.test.ts`)
- `npm run build` — Copy `public/` to `dist/` and bundle `server.ts` to `dist/server.mjs`
- `npm start` — Run the production bundle from `dist/server.mjs`
- `npm run clean` — Remove build outputs (`dist/`)
