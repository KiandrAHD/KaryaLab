import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3000);
const MYSQL_URL = process.env.MYSQL_URL || process.env.DATABASE_URL || '';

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

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};

const RATE_BUCKETS = new Map();
const MAX_STATE_BYTES = 512 * 1024;

let pool = null;
let dbReady = false;
let memoryState = null;

function createMysqlPool() {
  // shortcut: Railway managed MySQL 9 uses self-signed TLS without bundled CA; upgrade to strict CA cert in institutional prod
  const ssl = { rejectUnauthorized: false };
  if (MYSQL_URL) {
    const parsed = new URL(MYSQL_URL);
    return mysql.createPool({
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'railway',
      ssl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
    });
  }
  if (process.env.MYSQLHOST && process.env.MYSQLUSER && process.env.MYSQLDATABASE) {
    return mysql.createPool({
      host: process.env.MYSQLHOST,
      port: Number(process.env.MYSQLPORT || 3306),
      user: process.env.MYSQLUSER,
      password: process.env.MYSQLPASSWORD || '',
      database: process.env.MYSQLDATABASE,
      ssl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
    });
  }
  return null;
}

pool = createMysqlPool();

function clampStr(val, maxLen, fallback = '') {
  const s = val === null || val === undefined ? fallback : String(val);
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampRL(val, fallback = 1) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(9, Math.max(1, Math.round(n)));
}

function toMysqlDateTime(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 19).replace('T', ' ');
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(key, limit, windowMs = 60_000) {
  const now = Date.now();
  const entry = RATE_BUCKETS.get(key);
  if (!entry || now > entry.resetAt) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + windowMs });
    if (RATE_BUCKETS.size > 2000) {
      for (const [k, v] of RATE_BUCKETS.entries()) {
        if (now > v.resetAt) RATE_BUCKETS.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function isSameOriginMutationAllowed(req) {
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site' && fetchSite !== 'none') {
    return false;
  }
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

function validateStatePayload(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return 'Struktur state KaryaLab tidak valid.';
  }
  if (!Array.isArray(state.projects) || !Array.isArray(state.partnerNeeds)) {
    return 'Daftar proyek dan kebutuhan mitra wajib berupa array.';
  }
  if (state.projects.length > 150 || state.partnerNeeds.length > 150) {
    return 'Jumlah proyek atau kebutuhan melebihi batas maksimum prototipe.';
  }
  if (Array.isArray(state.students) && state.students.length > 120) {
    return 'Jumlah akun siswa melebihi batas maksimum prototipe.';
  }
  if (Array.isArray(state.partners) && state.partners.length > 120) {
    return 'Jumlah organisasi mitra melebihi batas maksimum prototipe.';
  }
  if (Array.isArray(state.collaborations) && state.collaborations.length > 200) {
    return 'Jumlah permintaan kolaborasi melebihi batas maksimum prototipe.';
  }
  if (Array.isArray(state.auditLogs) && state.auditLogs.length > 600) {
    return 'Jumlah catatan audit dalam payload melebihi batas maksimum.';
  }
  return null;
}

/**
 * Skema tabel MySQL mengikuti konvensi plural snake_case pada .KaryaLab-Planning/Database.md & ERD.md
 */
async function ensureSchema() {
  if (!pool) return;
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        id VARCHAR(64) PRIMARY KEY,
        payload LONGTEXT NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS student_profiles (
        id VARCHAR(64) PRIMARY KEY,
        display_name VARCHAR(160) NOT NULL,
        major VARCHAR(64) NOT NULL,
        grade VARCHAR(32) NOT NULL,
        email_status VARCHAR(32) NOT NULL,
        account_status VARCHAR(32) NOT NULL,
        verification_status VARCHAR(64) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_student_verification_status (verification_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_organizations (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        sector VARCHAR(120) NOT NULL,
        location VARCHAR(160) NOT NULL,
        account_status VARCHAR(32) NOT NULL,
        verification_status VARCHAR(64) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_partner_verification_status (verification_status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS projects (
        id VARCHAR(64) PRIMARY KEY,
        slug VARCHAR(180) NOT NULL UNIQUE,
        title VARCHAR(200) NOT NULL,
        category_id VARCHAR(64) NOT NULL,
        major VARCHAR(64) NOT NULL,
        ownership_type VARCHAR(32) NOT NULL,
        owner_display_name VARCHAR(160) NOT NULL,
        self_readiness_level TINYINT NOT NULL,
        verified_readiness_level TINYINT NULL,
        status VARCHAR(48) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_projects_status_category (status, category_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_needs (
        id VARCHAR(64) PRIMARY KEY,
        partner_id VARCHAR(64) NOT NULL,
        partner_name VARCHAR(200) NOT NULL,
        title VARCHAR(200) NOT NULL,
        category_id VARCHAR(64) NOT NULL,
        priority VARCHAR(32) NOT NULL,
        min_readiness_level TINYINT NOT NULL,
        status VARCHAR(48) NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_needs_status_partner (status, partner_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS collaboration_requests (
        id VARCHAR(64) PRIMARY KEY,
        project_id VARCHAR(64) NOT NULL,
        partner_id VARCHAR(64) NOT NULL,
        collaboration_type VARCHAR(64) NOT NULL,
        status VARCHAR(48) NOT NULL,
        active_consent_count INT NOT NULL DEFAULT 0,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_collab_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id VARCHAR(64) PRIMARY KEY,
        occurred_at DATETIME NOT NULL,
        actor_name VARCHAR(160) NOT NULL,
        actor_role VARCHAR(48) NOT NULL,
        object_type VARCHAR(48) NOT NULL,
        object_id VARCHAR(64) NOT NULL,
        object_label VARCHAR(200) NOT NULL,
        action VARCHAR(200) NOT NULL,
        outcome VARCHAR(32) NOT NULL,
        reason TEXT NOT NULL,
        INDEX idx_audit_occurred_at (occurred_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    dbReady = true;
    console.log('[KaryaLab] MySQL schema ready.');
  } finally {
    conn.release();
  }
}

async function syncRelationalTables(conn, state) {
  if (Array.isArray(state.students)) {
    await conn.query('DELETE FROM student_profiles');
    for (const s of state.students) {
      await conn.execute(
        `INSERT INTO student_profiles (id, display_name, major, grade, email_status, account_status, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          clampStr(s.id, 64),
          clampStr(s.displayName, 160),
          clampStr(s.major, 64),
          clampStr(s.grade, 32),
          clampStr(s.emailStatus, 32),
          clampStr(s.accountStatus, 32),
          clampStr(s.verificationStatus, 64),
        ]
      );
    }
  }

  if (Array.isArray(state.partners)) {
    await conn.query('DELETE FROM partner_organizations');
    for (const p of state.partners) {
      await conn.execute(
        `INSERT INTO partner_organizations (id, name, sector, location, account_status, verification_status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          clampStr(p.id, 64),
          clampStr(p.name, 200),
          clampStr(p.sector, 120),
          clampStr(p.location, 160),
          clampStr(p.accountStatus, 32),
          clampStr(p.verificationStatus, 64),
        ]
      );
    }
  }

  if (Array.isArray(state.projects)) {
    await conn.query('DELETE FROM projects');
    for (const prj of state.projects) {
      await conn.execute(
        `INSERT INTO projects (id, slug, title, category_id, major, ownership_type, owner_display_name, self_readiness_level, verified_readiness_level, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clampStr(prj.id, 64),
          clampStr(prj.slug || prj.id, 180),
          clampStr(prj.title, 200),
          clampStr(prj.categoryId, 64),
          clampStr(prj.major, 64),
          clampStr(prj.ownershipType || 'individual', 32),
          clampStr(prj.ownerDisplayName || 'Siswa Demo', 160),
          clampRL(prj.selfReadinessLevel, 1),
          prj.verifiedReadinessLevel === null || prj.verifiedReadinessLevel === undefined
            ? null
            : clampRL(prj.verifiedReadinessLevel, 1),
          clampStr(prj.status, 48),
        ]
      );
    }
  }

  if (Array.isArray(state.partnerNeeds)) {
    await conn.query('DELETE FROM partner_needs');
    for (const n of state.partnerNeeds) {
      await conn.execute(
        `INSERT INTO partner_needs (id, partner_id, partner_name, title, category_id, priority, min_readiness_level, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clampStr(n.id, 64),
          clampStr(n.partnerId, 64),
          clampStr(n.partnerName, 200),
          clampStr(n.title, 200),
          clampStr(n.categoryId, 64),
          clampStr(n.priority, 32),
          clampRL(n.minReadinessLevel, 1),
          clampStr(n.status, 48),
        ]
      );
    }
  }

  if (Array.isArray(state.collaborations)) {
    await conn.query('DELETE FROM collaboration_requests');
    for (const c of state.collaborations) {
      const activeConsents = Array.isArray(c.consents)
        ? c.consents.filter((cn) => !cn.revoked).length
        : 0;
      await conn.execute(
        `INSERT INTO collaboration_requests (id, project_id, partner_id, collaboration_type, status, active_consent_count)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          clampStr(c.id, 64),
          clampStr(c.projectId, 64),
          clampStr(c.partnerId, 64),
          clampStr(c.type, 64),
          clampStr(c.status, 48),
          activeConsents,
        ]
      );
    }
  }

  // Append-only audit log: never delete existing audit_logs rows on state sync
  if (Array.isArray(state.auditLogs)) {
    for (const log of state.auditLogs) {
      await conn.execute(
        `INSERT IGNORE INTO audit_logs (id, occurred_at, actor_name, actor_role, object_type, object_id, object_label, action, outcome, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          clampStr(log.id, 64),
          toMysqlDateTime(log.occurredAt),
          clampStr(log.actorName, 160),
          clampStr(log.actorRole, 48),
          clampStr(log.objectType, 48),
          clampStr(log.objectId, 64),
          clampStr(log.objectLabel, 200),
          clampStr(log.action, 200),
          clampStr(log.outcome, 32),
          clampStr(log.reason, 2000),
        ]
      );
    }
  }
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

function readRequestBody(req, maxBytes = MAX_STATE_BYTES) {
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
  let decodedPath = cleanPath;
  try {
    decodedPath = decodeURIComponent(cleanPath);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  let filePath = path.resolve(DIST_DIR, decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, ''));

  // Enforce strict directory boundary with path.sep to prevent prefix traversal
  if (filePath !== DIST_DIR && !filePath.startsWith(`${DIST_DIR}${path.sep}`)) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(503, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Build dist/ tidak ditemukan. Jalankan npm run build terlebih dahulu.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheHeader = ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable';
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': cacheHeader,
  });
  fs.createReadStream(filePath).pipe(res);
}

export function createKaryaLabServer() {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const ip = getClientIp(req);

    if (urlPath === '/api/health' && req.method === 'GET') {
      try {
        if (pool && dbReady) {
          const [[pRow], [nRow], [aRow], [sRow], [oRow], [cRow]] = await Promise.all([
            pool.query('SELECT COUNT(*) AS count FROM projects'),
            pool.query('SELECT COUNT(*) AS count FROM partner_needs'),
            pool.query('SELECT COUNT(*) AS count FROM audit_logs'),
            pool.query('SELECT COUNT(*) AS count FROM student_profiles'),
            pool.query('SELECT COUNT(*) AS count FROM partner_organizations'),
            pool.query('SELECT COUNT(*) AS count FROM collaboration_requests'),
          ]);
          return sendJson(res, 200, {
            ok: true,
            database: 'mysql',
            students: Number(sRow[0].count),
            partners: Number(oRow[0].count),
            projects: Number(pRow[0].count),
            partnerNeeds: Number(nRow[0].count),
            collaborations: Number(cRow[0].count),
            auditLogs: Number(aRow[0].count),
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
        console.error('[KaryaLab] /api/health error:', err);
        return sendJson(res, 500, { ok: false, error: 'Database health check gagal.' });
      }
    }

    if (urlPath === '/api/state' && req.method === 'GET') {
      try {
        if (pool && dbReady) {
          const [rows] = await pool.execute('SELECT payload, updated_at FROM app_state WHERE id = ?', ['primary']);
          if (Array.isArray(rows) && rows.length > 0) {
            return sendJson(res, 200, {
              exists: true,
              source: 'mysql',
              updatedAt: rows[0].updated_at,
              state: JSON.parse(rows[0].payload),
            });
          }
          return sendJson(res, 200, { exists: false, source: 'mysql', state: null });
        }
        return sendJson(res, 200, {
          exists: memoryState !== null,
          source: 'memory-fallback',
          state: memoryState,
        });
      } catch (err) {
        console.error('[KaryaLab] GET /api/state error:', err);
        return sendJson(res, 500, { ok: false, error: 'Gagal memuat data aplikasi.' });
      }
    }

    if (urlPath === '/api/state' && req.method === 'PUT') {
      if (!isSameOriginMutationAllowed(req)) {
        return sendJson(res, 403, { ok: false, error: 'Permintaan lintas origin ditolak.' });
      }
      const rl = checkRateLimit(`write:${ip}`, 60, 60_000);
      if (!rl.allowed) {
        return sendJson(
          res,
          429,
          { ok: false, error: 'Terlalu banyak permintaan penyimpanan. Coba lagi sebentar.' },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
      }

      try {
        const body = await readRequestBody(req);
        const nextState = body?.state;
        const validationError = validateStatePayload(nextState);
        if (validationError) {
          return sendJson(res, 400, { ok: false, error: validationError });
        }
        if (pool && dbReady) {
          const conn = await pool.getConnection();
          try {
            await conn.beginTransaction();
            await conn.execute(
              `INSERT INTO app_state (id, payload)
               VALUES ('primary', ?)
               ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = CURRENT_TIMESTAMP`,
              [JSON.stringify(nextState)]
            );
            await syncRelationalTables(conn, nextState);
            await conn.commit();
          } catch (txErr) {
            await conn.rollback();
            throw txErr;
          } finally {
            conn.release();
          }
          return sendJson(res, 200, { ok: true, source: 'mysql' });
        }
        memoryState = nextState;
        return sendJson(res, 200, { ok: true, source: 'memory-fallback' });
      } catch (err) {
        console.error('[KaryaLab] PUT /api/state error:', err);
        const isClientErr = err instanceof Error && (err.message === 'Payload terlalu besar' || err.message === 'JSON tidak valid');
        return sendJson(res, isClientErr ? 400 : 500, {
          ok: false,
          error: isClientErr ? err.message : 'Gagal menyimpan state aplikasi.',
        });
      }
    }

    if (urlPath === '/api/reset' && req.method === 'POST') {
      if (!isSameOriginMutationAllowed(req)) {
        return sendJson(res, 403, { ok: false, error: 'Permintaan lintas origin ditolak.' });
      }
      const rl = checkRateLimit(`reset:${ip}`, 5, 60_000);
      if (!rl.allowed) {
        return sendJson(
          res,
          429,
          { ok: false, error: 'Batas reset data demo tercapai. Tunggu sebentar sebelum mencoba lagi.' },
          { 'Retry-After': String(rl.retryAfterSec) }
        );
      }

      try {
        if (pool && dbReady) {
          await pool.execute('DELETE FROM app_state WHERE id = ?', ['primary']);
          await pool.query('DELETE FROM collaboration_requests');
          await pool.query('DELETE FROM partner_needs');
          await pool.query('DELETE FROM projects');
          await pool.query('DELETE FROM partner_organizations');
          await pool.query('DELETE FROM student_profiles');
        }
        memoryState = null;
        return sendJson(res, 200, { ok: true });
      } catch (err) {
        console.error('[KaryaLab] POST /api/reset error:', err);
        return sendJson(res, 500, { ok: false, error: 'Gagal mengatur ulang data demo.' });
      }
    }

    if (urlPath.startsWith('/api/')) {
      return sendJson(res, 404, { ok: false, error: 'Endpoint API tidak ditemukan.' });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { ok: false, error: 'Metode HTTP tidak diizinkan.' });
    }

    serveStatic(urlPath, res);
  });
}

async function start() {
  if (pool) {
    let retries = 8;
    while (retries > 0) {
      try {
        await ensureSchema();
        break;
      } catch (err) {
        retries -= 1;
        console.error(`[KaryaLab] MySQL init retry (${retries} left):`, err instanceof Error ? err.message : err);
        if (retries > 0) await new Promise((r) => setTimeout(r, 2500));
      }
    }
  } else {
    console.log('[KaryaLab] MYSQL_URL tidak diset; menjalankan mode fallback memori.');
  }

  const server = createKaryaLabServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[KaryaLab] Server listening on http://0.0.0.0:${PORT} (DB: ${dbReady ? 'MySQL' : 'Fallback'})`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start();
}
