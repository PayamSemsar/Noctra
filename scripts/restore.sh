#!/usr/bin/env bash
# scripts/restore.sh — Restore database from a backup file.
#
# Usage:
#   ./scripts/restore.sh ./backups/daily/db_20240115_120000.sql.gz

set -euo pipefail

cd "$(dirname "$0")/.."

DB_FILE="${1:-}"
if [ -z "$DB_FILE" ]; then
    echo "Usage: $0 <db_backup_file.sql.gz>"
    echo ""
    echo "Available backups:"
    find ./backups -name "db_*.sql.gz" -type f | sort | tail -10
    exit 1
fi

if [ ! -f "$DB_FILE" ]; then
    echo "ERROR: File not found: $DB_FILE"
    exit 1
fi

echo "=== Noctra database restore ==="
echo "Source: $DB_FILE"
echo ""
read -rp "This will OVERWRITE the current database. Continue? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 1
fi

echo "Restoring..."
gunzip < "$DB_FILE" | docker compose -f docker-compose.prod.yml exec -T mysql \
    mysql -u root -p"${MYSQL_ROOT_PASSWORD:-root_dev_pass}" noctra

echo "Restore complete."
echo "Verify the application is functioning correctly."
