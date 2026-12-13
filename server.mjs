import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3000);
const DATABASE_URL = process.env.DATABASE_URL || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

let pool = null;
let dbReady = false;
let memoryState = null;

function createPgPool(useSsl) {
  return new Pool({
    connectionString: DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
}

if (DATABASE_URL) {
  const defaultSsl =
    !DATABASE_URL.includes('localhost') && !DATABASE_URL.includes('127.0.0.1');
  pool = createPgPool(defaultSsl);
}

async function ensureSchema() {
  if (!pool) return;
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS karyalab_app_state (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS karyalab_projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category_id TEXT NOT NULL,
        major TEXT NOT NULL,
        status TEXT NOT NULL,
        self_rl INT NOT NULL,
        verified_rl INT,
        owner_name TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS karyalab_partner_needs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        partner_name TEXT NOT NULL,
        category_id TEXT NOT NULL,
        status TEXT NOT NULL,
        priority TEXT NOT NULL,
        min_rl INT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS karyalab_audit_logs (
        id TEXT PRIMARY KEY,
        occurred_at TIMESTAMPTZ NOT NULL,
        actor_name TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        object_type TEXT NOT NULL,
        object_label TEXT NOT NULL,
        action TEXT NOT NULL,
        outcome TEXT NOT NULL,
        reason TEXT NOT NULL
      );
    `);
    dbReady = true;
    console.log('[KaryaLab] PostgreSQL schema ready.');
  } finally {
    client.release();
  }
}

async function syncRelationalTables(client, state) {
  if (Array.isArray(state.projects)) {
    await client.query('DELETE FROM karyalab_projects');
    for (const p of state.projects) {
      await client.query(
        `INSERT INTO karyalab_projects (id, title, category_id, major, status, self_rl, verified_rl, owner_name, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
        [
          String(p.id),
          String(p.title),
          String(p.categoryId),
          String(p.major),
          String(p.status),
          Number(p.selfReadinessLevel || 1),
          p.verifiedReadinessLevel === null || p.verifiedReadinessLevel === undefined
            ? null
            : Number(p.verifiedReadinessLevel),
          String(p.ownerDisplayName || 'Siswa Demo'),
        ]
      );
    }
  }

  if (Array.isArray(state.partnerNeeds)) {
    await client.query('DELETE FROM karyalab_partner_needs');
    for (const n of state.partnerNeeds) {
      await client.query(
        `INSERT INTO karyalab_partner_needs (id, title, partner_name, category_id, status, priority, min_rl, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
        [
          String(n.id),
          String(n.title),
          String(n.partnerName),
          String(n.categoryId),
          String(n.status),
          String(n.priority),
          Number(n.minReadinessLevel || 1),
        ]
      );
    }
  }

  if (Array.isArray(state.auditLogs)) {
    for (const log of state.auditLogs) {
      await client.query(
        `INSERT INTO karyalab_audit_logs (id, occurred_at, actor_name, actor_role, object_type, object_label, action, outcome, reason)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          String(log.id),
          new Date(log.occurredAt || Date.now()).toISOString(),
          String(log.actorName),
          String(log.actorRole),
          String(log.objectType),
          String(log.objectLabel),
          String(log.action),
          String(log.outcome),
          String(log.reason),
        ]
      );
    }
  }
}

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function readRequestBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload terlalu besar'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqPath, res) {
  const cleanPath = reqPath.split('?')[0];
  let filePath = path.resolve(DIST_DIR, cleanPath === '/' ? 'index.html' : cleanPath.replace(/^\/+/, ''));

  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Build dist/ tidak ditemukan. Jalankan npm run build terlebih dahulu.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheHeader = ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable';
  res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': cacheHeader });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health' && req.method === 'GET') {
    try {
      if (pool && dbReady) {
        const [pRes, nRes, aRes] = await Promise.all([
          pool.query('SELECT COUNT(*)::int AS count FROM karyalab_projects'),
          pool.query('SELECT COUNT(*)::int AS count FROM karyalab_partner_needs'),
          pool.query('SELECT COUNT(*)::int AS count FROM karyalab_audit_logs'),
        ]);
        return sendJson(res, 200, {
          ok: true,
          database: 'postgresql',
          projects: pRes.rows[0].count,
          partnerNeeds: nRes.rows[0].count,
          auditLogs: aRes.rows[0].count,
          timestamp: new Date().toISOString(),
        });
      }
      return sendJson(res, 200, {
        ok: true,
        database: 'memory-fallback',
        projects: memoryState?.projects?.length ?? 0,
        partnerNeeds: memoryState?.partnerNeeds?.length ?? 0,
        auditLogs: memoryState?.auditLogs?.length ?? 0,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Database check failed' });
    }
  }

  if (urlPath === '/api/state' && req.method === 'GET') {
    try {
      if (pool && dbReady) {
        const result = await pool.query('SELECT payload, updated_at FROM karyalab_app_state WHERE id = $1', ['primary']);
        if (result.rows.length > 0) {
          return sendJson(res, 200, {
            exists: true,
            source: 'postgresql',
            updatedAt: result.rows[0].updated_at,
            state: result.rows[0].payload,
          });
        }
        return sendJson(res, 200, { exists: false, source: 'postgresql', state: null });
      }
      return sendJson(res, 200, {
        exists: memoryState !== null,
        source: 'memory-fallback',
        state: memoryState,
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Failed to load state' });
    }
  }

  if (urlPath === '/api/state' && req.method === 'PUT') {
    try {
      const body = await readRequestBody(req);
      const nextState = body?.state;
      if (!nextState || !Array.isArray(nextState.projects) || !Array.isArray(nextState.partnerNeeds)) {
        return sendJson(res, 400, { ok: false, error: 'Struktur state KaryaLab tidak valid.' });
      }
      if (pool && dbReady) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query(
            `INSERT INTO karyalab_app_state (id, payload, updated_at)
             VALUES ('primary', $1::jsonb, NOW())
             ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
            [JSON.stringify(nextState)]
          );
          await syncRelationalTables(client, nextState);
          await client.query('COMMIT');
        } catch (txErr) {
          await client.query('ROLLBACK');
          throw txErr;
        } finally {
          client.release();
        }
        return sendJson(res, 200, { ok: true, source: 'postgresql' });
      }
      memoryState = nextState;
      return sendJson(res, 200, { ok: true, source: 'memory-fallback' });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Failed to save state' });
    }
  }

  if (urlPath === '/api/reset' && req.method === 'POST') {
    try {
      if (pool && dbReady) {
        await pool.query('DELETE FROM karyalab_app_state WHERE id = $1', ['primary']);
        await pool.query('DELETE FROM karyalab_projects');
        await pool.query('DELETE FROM karyalab_partner_needs');
      }
      memoryState = null;
      return sendJson(res, 200, { ok: true });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Reset failed' });
    }
  }

  serveStatic(urlPath, res);
});

async function start() {
  if (pool) {
    let retries = 5;
    let triedNoSsl = false;
    while (retries > 0) {
      try {
        await ensureSchema();
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!triedNoSsl && msg.toLowerCase().includes('ssl')) {
          triedNoSsl = true;
          await pool.end().catch(() => {});
          pool = createPgPool(false);
          continue;
        }
        retries -= 1;
        console.error(`[KaryaLab] DB init retry (${retries} left):`, msg);
        if (retries > 0) await new Promise((r) => setTimeout(r, 2000));
      }
    }
  } else {
    console.log('[KaryaLab] DATABASE_URL tidak diset; menjalankan mode fallback memori.');
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[KaryaLab] Server listening on http://0.0.0.0:${PORT} (DB: ${dbReady ? 'PostgreSQL' : 'Fallback'})`);
  });
}

start();
