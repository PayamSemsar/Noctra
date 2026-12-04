#!/usr/bin/env bash
# scripts/backup.sh — Database + object storage backup.
#
# Retention:
#   Daily:   7 days
#   Weekly:  4 weeks
#   Monthly: 3 months
#
# Usage:
#   ./scripts/backup.sh [daily|weekly|monthly]
#
# Requires: docker compose (for accessing MySQL/MinIO containers)
#
# External backup destination: Set BACKUP_DEST env var to an rsync-able
# path (e.g. user@remote:/backups/noctra/ or s3://bucket/path/).

set -euo pipefail

cd "$(dirname "$0")/.."

PERIOD="${1:-daily}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups/${PERIOD}"
mkdir -p "$BACKUP_DIR"

echo "=== Noctra backup — ${PERIOD} (${TIMESTAMP}) ==="

# ---- MySQL backup ----
echo "[1/3] Backing up MySQL database..."
DB_FILE="${BACKUP_DIR}/db_${TIMESTAMP}.sql.gz"
if docker compose -f docker-compose.prod.yml exec -T mysql mysqldump \
    -u root -p"${MYSQL_ROOT_PASSWORD:-root_dev_pass}" \
    --single-transaction --routines --triggers \
    noctra 2>/dev/null | gzip > "$DB_FILE"; then
    echo "  ✓ Database backup: $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"
else
    echo "  ✗ Database backup failed!"
    exit 1
fi

# ---- MinIO/object storage backup ----
echo "[2/3] Backing up object storage..."
STORAGE_FILE="${BACKUP_DIR}/storage_${TIMESTAMP}.tar.gz"
if docker compose -f docker-compose.prod.yml exec -T minio \
    mc alias set local http://localhost:9000 \
    "${MINIO_ACCESS_KEY:-minioadmin}" \
    "${MINIO_SECRET_KEY:-minioadmin}" 2>/dev/null && \
    docker compose -f docker-compose.prod.yml exec -T minio \
    mc mirror --overwrite local/noctra-pages /tmp/backup 2>/dev/null && \
    docker compose -f docker-compose.prod.yml exec -T minio \
    tar czf - -C /tmp/backup . 2>/dev/null > "$STORAGE_FILE"; then
    echo "  ✓ Storage backup: $STORAGE_FILE ($(du -h "$STORAGE_FILE" | cut -f1))"
else
    echo "  ⚠ Storage backup skipped (MinIO not available or empty)."
    rm -f "$STORAGE_FILE"
fi

# ---- Config backup ----
echo "[3/3] Backing up configuration..."
CONFIG_FILE="${BACKUP_DIR}/config_${TIMESTAMP}.tar.gz"
tar czf "$CONFIG_FILE" \
    docker-compose.prod.yml \
    Caddyfile \
    prisma/schema.prisma \
    .env.example 2>/dev/null || true
echo "  ✓ Config backup: $CONFIG_FILE"

# ---- Retention enforcement ----
enforce_retention() {
    local dir="$1"
    local keep="$2"
    if [ -d "$dir" ]; then
        local files=($(ls -1t "$dir" 2>/dev/null))
        local count=${#files[@]}
        if [ "$count" -gt "$keep" ]; then
            for f in "${files[@]:$keep}"; do
                rm -f "$dir/$f"
                echo "  Purged old backup: $dir/$f"
            done
        fi
    fi
}

echo "=== Enforcing retention ==="
enforce_retention "./backups/daily" 21    # 7 days × 3 files per backup
enforce_retention "./backups/weekly" 12   # 4 weeks × 3 files per backup
enforce_retention "./backups/monthly" 9   # 3 months × 3 files per backup

# ---- External copy (if configured) ----
if [ -n "${BACKUP_DEST:-}" ]; then
    echo "=== Copying to external destination: $BACKUP_DEST ==="
    rsync -avz --delete "./backups/" "$BACKUP_DEST/" || echo "  ⚠ External copy failed!"
fi

echo "=== Backup complete ==="
echo "To restore:"
echo "  gunzip < $DB_FILE | docker compose -f docker-compose.prod.yml exec -T mysql mysql -u root -pPASSWORD noctra"
