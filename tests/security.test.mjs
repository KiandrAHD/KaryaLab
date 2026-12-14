import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createKaryaLabServer } from '../server.mjs';

function request(port, { method = 'GET', path = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('error', reject);
    if (body !== null) req.write(body);
    req.end();
  });
}

test('Server enforces security headers, CSRF checks, traversal guard, validation, and rate limit', async (t) => {
  const server = createKaryaLabServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  t.after(() => new Promise((resolve) => server.close(resolve)));

  // 1. Security headers on API & static HTML
  const health = await request(port, { path: '/api/health' });
  assert.equal(health.status, 200);
  assert.equal(health.headers['x-content-type-options'], 'nosniff');
  assert.equal(health.headers['x-frame-options'], 'DENY');
  assert.equal(health.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.ok(String(health.headers['content-security-policy']).includes("frame-ancestors 'none'"));

  // 2. Path traversal blocked
  const traversal = await request(port, { path: '/%2e%2e/package.json' });
  assert.equal(traversal.status, 403);
  assert.ok(!traversal.body.includes('"mysql2"'));

  // 3. Cross-site CSRF blocked on PUT /api/state & POST /api/reset
  const csrfPut = await request(port, {
    method: 'PUT',
    path: '/api/state',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'cross-site',
      Origin: 'https://evil.example',
    },
    body: JSON.stringify({ state: { projects: [], partnerNeeds: [] } }),
  });
  assert.equal(csrfPut.status, 403);

  const csrfReset = await request(port, {
    method: 'POST',
    path: '/api/reset',
    headers: { Origin: 'https://evil.example' },
  });
  assert.equal(csrfReset.status, 403);

  // 4. Schema validation rejects malformed / oversized payload
  const badPayload = await request(port, {
    method: 'PUT',
    path: '/api/state',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: { projects: 'not-array', partnerNeeds: [] } }),
  });
  assert.equal(badPayload.status, 400);

  const hugeProjects = Array.from({ length: 160 }, (_, i) => ({ id: `p-${i}` }));
  const oversized = await request(port, {
    method: 'PUT',
    path: '/api/state',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: { projects: hugeProjects, partnerNeeds: [] } }),
  });
  assert.equal(oversized.status, 400);

  // 5. Unknown API returns 404 JSON & invalid method on static returns 405
  const notFound = await request(port, { path: '/api/unknown' });
  assert.equal(notFound.status, 404);
  const badMethod = await request(port, { method: 'DELETE', path: '/' });
  assert.equal(badMethod.status, 405);

  // 6. Rate limiting on /api/reset (limit 5/min)
  for (let i = 0; i < 5; i += 1) {
    const ok = await request(port, { method: 'POST', path: '/api/reset' });
    assert.equal(ok.status, 200);
  }
  const limited = await request(port, { method: 'POST', path: '/api/reset' });
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers['retry-after']) >= 1);
});
