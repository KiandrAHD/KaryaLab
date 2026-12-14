#!/usr/bin/env bash
# Menyiapkan backend/.env dan database disposable untuk Playwright di CI.
# DESTRUCTIVE: menjalankan migrate:fresh --seed pada DB_DATABASE.
# Jangan jalankan terhadap database development lokal kecuali DB_DATABASE memang
# database disposable khusus E2E.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/backend"

: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_DATABASE:=karyalab_e2e}"
: "${DB_USERNAME:=root}"
: "${DB_PASSWORD:=}"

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
