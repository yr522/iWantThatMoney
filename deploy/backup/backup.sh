#!/usr/bin/env bash
# Encrypted database backups.
#   backup.sh dump <file>      DATABASE_URL -> encrypted file, after proving that it restores into CHECK_DATABASE_URL
#   backup.sh restore <file>   encrypted file -> DATABASE_URL, which must be empty. Needs BACKUP_KEY (private key file)
# PostgreSQL tools run in Docker when available, so their version always matches the server's.
set -euo pipefail
umask 077

PG_VERSION=17
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# The address goes through the environment: command lines are visible to other programs.
pg() {
  local url="$1"; shift
  if command -v docker >/dev/null; then
    URL="$url" docker run --rm -i --network host -e URL "postgres:$PG_VERSION" sh -c '"$@" -d "$URL"' sh "$@"
  else
    URL="$url" sh -c '"$@" -d "$URL"' sh "$@"
  fi
}
restore_into() { pg "$1" pg_restore --no-owner --no-acl --exit-on-error --single-transaction < "$work/db.dump"; }
ask() { pg "$1" psql -XAtq -v ON_ERROR_STOP=1 -c "$2"; }
TABLES="select count(*) from information_schema.tables where table_schema in ('public', 'drizzle')"
SUMMARY="select 'accounts ' || (select count(*) from accounts) || ', characters ' || (select count(*) from characters) || ', letters ' || (select count(*) from letters) || ', migrations ' || (select count(*) from drizzle.__drizzle_migrations)"

case "${1:-}" in
  dump)
    pg "$DATABASE_URL" pg_dump --format=custom --no-owner --no-acl > "$work/db.dump"
    restore_into "$CHECK_DATABASE_URL"
    summary="$(ask "$CHECK_DATABASE_URL" "$SUMMARY")"
    echo "restored copy: $summary"
    openssl cms -encrypt -binary -aes-256-gcm -outform DER -in "$work/db.dump" -out "$2" "$here/backup-cert.pem"
    ;;
  restore)
    openssl cms -decrypt -binary -inform DER -in "$2" -inkey "$BACKUP_KEY" -out "$work/db.dump"
    tables="$(ask "$DATABASE_URL" "$TABLES")"
    if [ "$tables" != 0 ]; then echo "The target database is not empty." >&2; exit 1; fi
    restore_into "$DATABASE_URL"
    summary="$(ask "$DATABASE_URL" "$SUMMARY")"
    echo "restored: $summary"
    ;;
  *) echo "usage: backup.sh dump|restore <file>" >&2; exit 2 ;;
esac
