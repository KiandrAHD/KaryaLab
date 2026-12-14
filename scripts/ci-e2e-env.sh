#!/usr/bin/env bash
# Menyiapkan backend/.env dan database disposable untuk Playwright (dipakai job e2e CI).
#
# DESTRUCTIVE: skrip ini menyalin ulang backend/.env dari .env.example dan
# menjalankan `migrate:fresh --force --seed` pada DB_DATABASE. Penjaga di bawah
# menolak nama database umum (karyalab, karyalab_testing, mysql, information_schema)
# kecuali CI_E2E_ALLOW_DESTRUCTIVE=1 diberikan secara sadar.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/backend"

: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_DATABASE:=karyalab_e2e}"
: "${DB_USERNAME:=root}"
: "${DB_PASSWORD:=}"

case "$DB_DATABASE" in
  karyalab|karyalab_testing|mysql|information_schema|performance_schema|sys)
    if [ "${CI_E2E_ALLOW_DESTRUCTIVE:-0}" != "1" ]; then
      echo "ci-e2e-env: menolak menjalankan migrate:fresh pada database '${DB_DATABASE}'." >&2
      echo "ci-e2e-env: gunakan database disposable (mis. DB_DATABASE=karyalab_e2e)," >&2
      echo "ci-e2e-env: atau set CI_E2E_ALLOW_DESTRUCTIVE=1 bila benar-benar disengaja." >&2
      exit 1
    fi
    ;;
esac

cp .env.example .env

set_env() {
  local key="$1" value="$2"
  sed -i "s|^${key}=.*|${key}=${value}|" .env
}

set_env APP_ENV local
set_env DB_CONNECTION mysql
set_env DB_HOST "$DB_HOST"
set_env DB_PORT "$DB_PORT"
set_env DB_DATABASE "$DB_DATABASE"
set_env DB_USERNAME "$DB_USERNAME"
set_env DB_PASSWORD "$DB_PASSWORD"
set_env SESSION_DRIVER database
set_env CACHE_STORE database
set_env QUEUE_CONNECTION sync
set_env MAIL_MAILER log
set_env SANCTUM_STATEFUL_DOMAINS "localhost,localhost:5173,127.0.0.1,127.0.0.1:5173"
set_env FRONTEND_URL "http://localhost:5173"

php artisan key:generate --force
php artisan migrate:fresh --force --seed
