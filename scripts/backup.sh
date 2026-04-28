#!/bin/bash
# =============================================================================
# South Spring Suite – Database Backup Script
# =============================================================================
# Purpose: Creates a compressed backup of the MySQL database.
#           Retains backups for 7 days.
# =============================================================================

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/southspring/backups"
DB_NAME="southspring"
DB_USER="southspring_app"
DB_PASS="SouthSpringRoot2024!"  # Will be replaced by install.sh with actual password
NAS_PATH="/mnt/nas/southspring/backups"

mkdir -p "$BACKUP_DIR"

# Create backup
mysqldump -u "$DB_USER" -p"$DB_PASS" --single-transaction --routines --triggers "$DB_NAME" | gzip > "$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz"

# Copy to NAS if mounted
if [ -d "$NAS_PATH" ]; then
    cp "$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz" "$NAS_PATH/"
fi

# Retain only the last 7 days of backups (672 files for 15-minute intervals)
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete