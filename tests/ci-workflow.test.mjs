import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('workflow CI menjalankan backend, frontend, dan e2e', () => {
  const wf = read('.github/workflows/ci.yml');
  for (const job of ['backend:', 'frontend:', 'e2e:']) {
    assert.ok(wf.includes(job), `job ${job} hilang dari ci.yml`);
  }
  assert.match(wf, /image:\s*mysql:8\.4/);
  assert.ok(wf.includes('scripts/ci-backend.sh'));
  // E2E tidak boleh menyentuh database pengembangan: nama DB disposable wajib.
  assert.ok(
    !/DB_DATABASE:\s*karyalab\s*$/m.test(wf),
    'job e2e tidak boleh memakai DB_DATABASE=karyalab (migrate:fresh akan menghapus data dev)'
  );
  assert.ok(wf.includes('DB_DATABASE: karyalab_e2e'));
  assert.ok(wf.includes('npm ci'));
  assert.ok(wf.includes('npm run typecheck'));
  assert.ok(wf.includes('npm test'), 'unit test Vitest harus dijalankan');
  assert.ok(wf.includes('playwright test'));
  assert.ok(!wf.includes('server.mjs'), 'jalur legacy server.mjs tidak boleh ikut CI');
});

test('workflow CI tidak pernah mencetak rahasia', () => {
  const wf = read('.github/workflows/ci.yml');
  assert.ok(!/echo\s+.*\$\{\{\s*secrets\./i.test(wf));
  assert.ok(!wf.includes('cat backend/.env'));
});

test('playwright memakai alamat dari env', () => {
  const cfg = read('playwright.config.ts');
  assert.ok(cfg.includes('E2E_BACKEND_URL'));
  assert.ok(cfg.includes('E2E_FRONTEND_URL'));
  assert.ok(cfg.includes('VITE_BACKEND_URL'));
  assert.ok(cfg.includes('reuseExistingServer: !process.env.CI'));
  // Port webServer harus diturunkan dari env, bukan hardcode 8000/5173.
  assert.ok(cfg.includes('BACKEND_PORT'), 'port backend harus berasal dari env');
  assert.ok(cfg.includes('FRONTEND_PORT'), 'port frontend harus berasal dari env');
  assert.match(cfg, /--port=\$\{BACKEND_PORT\}/);
  assert.match(cfg, /--port \$\{FRONTEND_PORT\}/);
});

test('scripts/ci-backend.sh memasang dependency sebelum memanggil artisan', () => {
  const sh = read('scripts/ci-backend.sh');
  const composerAt = sh.indexOf('composer install');
  assert.ok(composerAt !== -1, 'composer install harus ada');
  for (const call of ['php artisan key:generate', 'php artisan migrate', 'php artisan test']) {
    const at = sh.indexOf(call);
    assert.ok(at !== -1, `${call} harus ada`);
    assert.ok(
      composerAt < at,
      `composer install harus mendahului "${call}" (vendor/autoload.php belum ada di runner bersih)`
    );
  }
});

test('scripts/ci-backend.sh tidak menimpa APP_ENV untuk test', () => {
  const sh = read('scripts/ci-backend.sh');
  // APP_ENV=local membuat PHPUnit memakai konfigurasi non-testing: login jadi 419
  // karena middleware CSRF aktif. phpunit.xml yang menentukan APP_ENV=testing.
  assert.ok(
    !/^\s*export\s+APP_ENV=/m.test(sh),
    'skrip tidak boleh mengekspor APP_ENV (mengalahkan phpunit.xml karena PHPUnit tidak memaksa env)'
  );
});

test('backend/.env tidak ter-track git', () => {
  const tracked = execFileSync('git', ['ls-files', 'backend/.env'], {
    cwd: fileURLToPath(root),
    encoding: 'utf8',
  }).trim();
  assert.equal(tracked, '');
  assert.ok(existsSync(new URL('backend/.env.example', root)));
});
