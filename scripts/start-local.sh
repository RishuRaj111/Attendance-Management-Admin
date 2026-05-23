#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/../backend"
FRONTEND_DIR="$ROOT_DIR/admin-panel"

BINDIR="${ATTENDANCE_PG_BIN:-/usr/lib/postgresql/16/bin}"
PGDATA="${ATTENDANCE_PGDATA:-/tmp/attendance-pg-local}"
SOCKDIR="${ATTENDANCE_PGSOCK:-/tmp/attendance-pg-sock}"
DB_HOST="${ATTENDANCE_DB_HOST:-127.0.0.1}"
DB_PORT="${ATTENDANCE_DB_PORT:-5433}"
DB_NAME="${ATTENDANCE_DB_NAME:-Attendance}"
DB_USER="${ATTENDANCE_DB_USER:-postgres}"
DB_PASS="${ATTENDANCE_DB_PASS:-admin}"
BACKEND_LOG="${ATTENDANCE_BACKEND_LOG:-/tmp/attendance-backend.log}"
FRONTEND_LOG="${ATTENDANCE_FRONTEND_LOG:-/tmp/attendance-frontend.log}"
PG_LOG="$PGDATA/server.log"

mkdir -p "$PGDATA" "$SOCKDIR"

if ! "$BINDIR/pg_isready" -h "$DB_HOST" -p "$DB_PORT" >/dev/null 2>&1; then
  if [ ! -f "$PGDATA/PG_VERSION" ]; then
    echo "Initializing local Postgres cluster in $PGDATA"
    "$BINDIR/initdb" -A trust -U "$DB_USER" -D "$PGDATA" >/tmp/attendance-pg-init.log 2>&1
  fi

  if ! "$BINDIR/pg_ctl" -D "$PGDATA" status >/dev/null 2>&1; then
    echo "Starting local Postgres on $DB_HOST:$DB_PORT"
    "$BINDIR/pg_ctl" -D "$PGDATA" -l "$PG_LOG" \
      -o "-p $DB_PORT -c listen_addresses=$DB_HOST -c unix_socket_directories=$SOCKDIR" \
      start
  fi
fi

for _ in $(seq 1 20); do
  if "$BINDIR/pg_isready" -h "$DB_HOST" -p "$DB_PORT" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! "$BINDIR/pg_isready" -h "$DB_HOST" -p "$DB_PORT" >/dev/null 2>&1; then
  echo "Postgres did not become ready on $DB_HOST:$DB_PORT"
  exit 1
fi

"$BINDIR/createdb" -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" >/dev/null 2>&1 || true

export DB_HOST DB_PORT DB_USER DB_PASS DB_NAME

echo "Running backend migrations"
cd "$BACKEND_DIR"
./node_modules/.bin/sequelize-cli db:migrate
node init_admin.js

: > "$BACKEND_LOG"
: > "$FRONTEND_LOG"

backend_pid=""
frontend_pid=""

cleanup() {
  if [ -n "$backend_pid" ]; then
    kill "$backend_pid" 2>/dev/null || true
  fi
  if [ -n "$frontend_pid" ]; then
    kill "$frontend_pid" 2>/dev/null || true
  fi
}

trap cleanup INT TERM EXIT

echo "Starting backend and frontend"
nohup env DB_HOST="$DB_HOST" DB_PORT="$DB_PORT" DB_USER="$DB_USER" DB_PASS="$DB_PASS" DB_NAME="$DB_NAME" npm run dev >"$BACKEND_LOG" 2>&1 &
backend_pid=$!

nohup npm --prefix "$FRONTEND_DIR" run dev -- --host 127.0.0.1 >"$FRONTEND_LOG" 2>&1 &
frontend_pid=$!

echo "Backend log: $BACKEND_LOG"
echo "Frontend log: $FRONTEND_LOG"
echo "Frontend URL: http://127.0.0.1:5173"
echo "Backend URL: http://127.0.0.1:5000"

tail -f "$BACKEND_LOG" "$FRONTEND_LOG"
