#!/usr/bin/env bash
# Menyiapkan dan menjalankan test backend Laravel.
#
# Dipakai job `backend` di CI dan dapat dijalankan lokal:
#   ./scripts/ci-backend.sh                  # lokal (memakai backend/.env)
#   DB_HOST=127.0.0.1 ./scripts/ci-backend.sh # CI (PHP native membaca env)
#
# Variabel DB_*/APP_ENV/MAIL_MAILER/QUEUE_CONNECTION diekspor sebagai environment
# proses, jadi backend/.env tidak pernah ditulis ulang.
#
# Catatan: shim `php` milik lerd tidak meneruskan environment host ke container,
# sehingga saat dijalankan lokal nilai DB_* datang dari backend/.env (dan DB_DATABASE
# dari backend/phpunit.xml). Di CI PHP berjalan native sehingga env menang.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/backend"

export DB_CONNECTION="${DB_CONNECTION:-mysql}"
export DB_HOST="${DB_HOST:-127.0.0.1}"
export DB_PORT="${DB_PORT:-3306}"
export DB_DATABASE="${DB_DATABASE:-karyalab_testing}"
export DB_USERNAME="${DB_USERNAME:-root}"
export DB_PASSWORD="${DB_PASSWORD:-}"
# APP_ENV/MAIL_MAILER/QUEUE_CONNECTION sengaja TIDAK diekspor: phpunit.xml sudah
# menetapkan nilai testing, dan mengekspor APP_ENV=local di sini membuat login
# diuji dengan konfigurasi non-testing (419 CSRF).

if [ ! -f .env ]; then
  cp .env.example .env
fi

# Composer lebih dulu: runner bersih tidak punya vendor/, sehingga `php artisan`
# gagal dengan "Failed opening required vendor/autoload.php".
composer install --no-interaction --prefer-dist --no-progress

if ! grep -q '^APP_KEY=base64:' .env; then
  php artisan key:generate --force
fi

# phpunit.xml memakai DB_DATABASE=karyalab_testing; jalankan migration terkini.
php artisan migrate --force

php artisan test "$@"
