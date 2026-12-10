#!/usr/bin/env bash
# Ежедневный бэкап SQLite-базы metio с отправкой в restic.
# Требует sqlite3 на хосте (apt install sqlite3).
set -euo pipefail

STAMP="$(date -u +%Y-%m-%dT%H-%M-%SZ)"
DB="${METIO_DB:-/srv/metio/apps/api/prisma/dev.db}"
TMP_DIR="${TMP_DIR:-/tmp/metio-backup}"
mkdir -p "$TMP_DIR"

# .backup — корректный снимок на живой базе (учитывает WAL).
sqlite3 "$DB" ".backup '$TMP_DIR/metio-$STAMP.db'"

restic backup "$TMP_DIR" --tag metio-db
restic forget --tag metio-db --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune

rm -rf "$TMP_DIR"
