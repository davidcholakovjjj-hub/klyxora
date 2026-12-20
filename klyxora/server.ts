import { ZipArchive, type ArchiverError } from 'archiver';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname);
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.resolve(ROOT_DIR, 'public');
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD =
  process.env.NODE_ENV === 'production' && fs.existsSync(path.join(DIST_DIR, 'index.html'));
const STATIC_DIR = IS_PROD ? DIST_DIR : PUBLIC_DIR;

const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  '.playwright-cli',
  '.vite',
  '.cache',
  'coverage',
  'aistudio',
  '.aistudio',
]);

const EXCLUDED_FILES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  '.DS_Store',
]);

function isInsideRoot(targetPath: string, root: string): boolean {
  const resolvedRoot = path.resolve(root);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

function collectSourceFiles(
  baseDir: string,
  currentDir: string,
  out: Array<{ abs: string; rel: string }>
): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const abs = path.resolve(currentDir, entry.name);
    if (!isInsideRoot(abs, baseDir)) continue;
    const rel = path.relative(baseDir, abs).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      collectSourceFiles(baseDir, abs, out);
      continue;
    }
    if (!entry.isFile()) continue;
    if (EXCLUDED_FILES.has(entry.name)) continue;
    if (entry.name.endsWith('.log') || entry.name.endsWith('.tmp') || entry.name.endsWith('.zip')) {
      continue;
    }
    if (rel.startsWith('public/assets/aistudio/')) continue;
    out.push({ abs, rel });
  }
}

const DEFAULT_SUPABASE_URL = 'https://qknbgyexxnglvyyotwhz.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_x2vhxchIyk0T27_8kTcLrw_YOmHgyMH';

function getSupabaseConfig(): { url: string; anonKey: string } {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY).trim();
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid SUPABASE_URL configuration.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('SUPABASE_URL must use https.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    !host.endsWith('.supabase.co')
  ) {
    throw new Error('SUPABASE_URL must point to a Supabase HTTPS endpoint.');
  }
  return { url: parsed.origin, anonKey };
}

async function verifySupabaseAdmin(
  authHeader: string | undefined
): Promise<{ ok: true; userId: string } | { ok: false; status: number; error: string }> {
  if (!authHeader || !/^Bearer\s+\S+$/i.test(authHeader.trim())) {
    return { ok: false, status: 401, error: 'Admin sign-in required.' };
  }
  const token = authHeader.trim().slice(7).trim();
  if (!token || token.length < 20 || token.length > 8192) {
    return { ok: false, status: 401, error: 'Invalid authentication token.' };
  }

  let cfg: { url: string; anonKey: string };
  try {
    cfg = getSupabaseConfig();
  } catch {
    return { ok: false, status: 500, error: 'Auth verification is unavailable.' };
  }

  const headers = {
    apikey: cfg.anonKey,
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };

  try {
    const userRes = await fetch(`${cfg.url}/auth/v1/user`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(7000),
    });
    if (!userRes.ok) {
      return { ok: false, status: 401, error: 'Session expired or invalid.' };
    }
    const user = (await userRes.json()) as { id?: unknown };
    const userId = typeof user?.id === 'string' ? user.id.trim() : '';
    if (!userId || !/^[0-9a-f-]{16,64}$/i.test(userId)) {
      return { ok: false, status: 401, error: 'Invalid user identity.' };
    }

    const profRes = await fetch(
      `${cfg.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role,banned`,
      {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(7000),
      }
    );
    if (!profRes.ok) {
      return { ok: false, status: 403, error: 'Could not verify admin privileges.' };
    }
    const rows = (await profRes.json()) as Array<{ role?: unknown; banned?: unknown }>;
    const profile = Array.isArray(rows) ? rows[0] : null;
    if (!profile || profile.banned === true || profile.role !== 'admin') {
      return { ok: false, status: 403, error: 'Only administrator accounts can download the source ZIP.' };
    }
    return { ok: true, userId };
  } catch {
    return { ok: false, status: 502, error: 'Unable to reach authentication service.' };
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, name: 'KLYXORA', version: '2.0.0' });
  });

  app.get('/api/download-zip', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Authorization');

    const auth = await verifySupabaseAdmin(req.headers.authorization);
    if (!auth.ok) {
      res.status(auth.status).json({ error: auth.error });
      return;
    }

    const projectRoot = IS_PROD ? path.resolve(ROOT_DIR, '..') : ROOT_DIR;
    const files: Array<{ abs: string; rel: string }> = [];
    collectSourceFiles(projectRoot, projectRoot, files);

    if (files.length === 0 || !files.some((f) => f.rel === 'package.json')) {
      files.length = 0;
      collectSourceFiles(process.cwd(), process.cwd(), files);
    }

    if (files.length === 0) {
      res.status(404).json({ error: 'No source files found to archive.' });
      return;
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="klyxora-source.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Archive-Files', String(files.length));

    const archive = new ZipArchive({ zlib: { level: 9 } });

    archive.on('warning', (err: ArchiverError) => {
      if (err.code !== 'ENOENT') {
        console.warn('ZIP warning:', err.message);
      }
    });

    archive.on('error', (err: ArchiverError) => {
      console.error('ZIP archive error:', err.message);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to create source archive.' });
      } else {
        res.destroy(err);
      }
    });

    res.on('close', () => {
      if (!res.writableEnded) {
        archive.abort();
      }
    });

    archive.pipe(res);

    for (const file of files) {
      archive.file(file.abs, { name: `klyxora/${file.rel}` });
    }

    const readme = [
      '# KLYXORA — Fixed & Smoothened Source Code',
      '',
      'Your exact original KLYXORA app with every ready wallpaper preserved, avatar bugs fixed,',
      'admin-only ZIP download protection, 18 discoverable Easter eggs + Secret Codex,',
      'and buttery GSAP-powered smooth 3D transitions.',
      '',
      '## Key Files',
      '- `public/index.html` — Your original KLYXORA app (Avatar Studio & fallback fixes, admin sync hooks)',
      '- `public/kx-smooth-3d.css` — GPU-composited smooth 3D transition & Easter egg styles',
      '- `public/kx-smooth-3d.js` — GSAP 3D parallax, spring transitions, card tilt & admin-only ZIP button',
      '- `public/kx-easter-eggs.js` — 18 discoverable Easter eggs & Secret Codex tracker',
      '- `public/vendor/gsap.min.js` — Local GSAP library (no broken CDN dependency)',
      '- `public/manifest.json`, `public/sw.js`, `public/icons/*`, `public/google008ba311b41a73e6.html` — Fixed PWA & verification assets',
      '- `server.ts` — Express server with admin-verified `/api/download-zip`',
      '',
      '## Quick Start',
      '1. `npm install`',
      '2. `npm run dev` (runs on http://localhost:3000)',
      '3. `npm run build && npm start` for production',
      '',
    ].join('\n');
    archive.append(readme, { name: 'klyxora/README.md' });

    void archive.finalize();
  });

  // Serve exact original patched KLYXORA site & all fixed public assets directly
  app.use(
    express.static(STATIC_DIR, {
      extensions: ['html'],
      index: 'index.html',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
    res.sendFile(path.join(STATIC_DIR, 'index.html'));
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KLYXORA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KLYXORA server:', err);
  process.exit(1);
});
