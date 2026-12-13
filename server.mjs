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

let pool = null;
let dbReady = false;
let memoryState = null;

function createMysqlPool() {
  if (MYSQL_URL) {
    const parsed = new URL(MYSQL_URL);
    return mysql.createPool({
      host: parsed.hostname,
      port: Number(parsed.port || 3306),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'railway',
      ssl: { rejectUnauthorized: false },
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
      ssl: { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
    });
  }
  return null;
}

pool = createMysqlPool();

function toMysqlDateTime(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().slice(0, 19).replace('T', ' ');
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
          String(s.id),
          String(s.displayName),
          String(s.major),
          String(s.grade),
          String(s.emailStatus),
          String(s.accountStatus),
          String(s.verificationStatus),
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
          String(p.id),
          String(p.name),
          String(p.sector),
          String(p.location),
          String(p.accountStatus),
          String(p.verificationStatus),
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
          String(prj.id),
          String(prj.slug || prj.id),
          String(prj.title),
          String(prj.categoryId),
          String(prj.major),
          String(prj.ownershipType || 'individual'),
          String(prj.ownerDisplayName || 'Siswa Demo'),
          Number(prj.selfReadinessLevel || 1),
          prj.verifiedReadinessLevel === null || prj.verifiedReadinessLevel === undefined
            ? null
            : Number(prj.verifiedReadinessLevel),
          String(prj.status),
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
          String(n.id),
          String(n.partnerId),
          String(n.partnerName),
          String(n.title),
          String(n.categoryId),
          String(n.priority),
          Number(n.minReadinessLevel || 1),
          String(n.status),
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
          String(c.id),
          String(c.projectId),
          String(c.partnerId),
          String(c.type),
          String(c.status),
          activeConsents,
        ]
      );
    }
  }

  if (Array.isArray(state.auditLogs)) {
    for (const log of state.auditLogs) {
      await conn.execute(
        `INSERT IGNORE INTO audit_logs (id, occurred_at, actor_name, actor_role, object_type, object_id, object_label, action, outcome, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          String(log.id),
          toMysqlDateTime(log.occurredAt),
          String(log.actorName),
          String(log.actorRole),
          String(log.objectType),
          String(log.objectId),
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
      return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Database check failed' });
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
      return sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Failed to save state' });
    }
  }

  if (urlPath === '/api/reset' && req.method === 'POST') {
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
      return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Reset failed' });
    }
  }

  serveStatic(urlPath, res);
});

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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[KaryaLab] Server listening on http://0.0.0.0:${PORT} (DB: ${dbReady ? 'MySQL' : 'Fallback'})`);
  });
}

start();
