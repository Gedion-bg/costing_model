#!/bin/bash
# =============================================================================
# South Spring Suite – Disaster Recovery Restore Script
# =============================================================================
# Purpose: Restores the application and database from the latest backup.
# Usage:   sudo bash restore.sh [BACKUP_FILE]
# =============================================================================

set -e

if [ "$EUID" -ne 0 ]; then
    echo "❌ This script must be run as root. Use: sudo bash restore.sh"
    exit 1
fi

echo "🛟 South Spring Suite – Disaster Recovery"
echo "=========================================="
START_TIME=$(date +%s)

# -----------------------------------------------------------------------------
# 1. Install Dependencies (same as install.sh)
# -----------------------------------------------------------------------------
echo "📦 Installing dependencies..."
apt update
apt install -y nginx mysql-server nodejs npm git curl

# -----------------------------------------------------------------------------
# 2. Create Directory Structure
# -----------------------------------------------------------------------------
echo "📁 Creating directories..."
mkdir -p /opt/southspring/{backend,logs,uploads,backups}
mkdir -p /var/www/southspring

if ! id "southspring" &>/dev/null; then
    useradd -r -s /bin/false southspring
fi

# -----------------------------------------------------------------------------
# 3. Clone or Copy Application Code
# -----------------------------------------------------------------------------
echo "📥 Deploying application code..."
# Assuming the code is available in the current directory or via git
if [ -d "./South_Spring" ]; then
    cp -r ./South_Spring/* /opt/southspring/
elif [ -d "/opt/southspring-backup-repo" ]; then
    cp -r /opt/southspring-backup-repo/* /opt/southspring/
else
    echo "❌ Application code not found. Please ensure the South_Spring folder is present."
    exit 1
fi

# -----------------------------------------------------------------------------
# 4. Install Backend Dependencies
# -----------------------------------------------------------------------------
echo "📦 Installing backend dependencies..."
cd /opt/southspring/backend
sudo -u southspring npm ci --production

# -----------------------------------------------------------------------------
# 5. Build Frontend
# -----------------------------------------------------------------------------
echo "🎨 Building frontend..."
cd /opt/southspring/frontend
sudo -u southspring npm ci
sudo -u southspring npm run build
cp -r dist/* /var/www/southspring/
chown -R www-data:www-data /var/www/southspring

# -----------------------------------------------------------------------------
# 6. Restore Database from Latest Backup
# -----------------------------------------------------------------------------
echo "🗄️ Restoring database..."

# Determine backup file: use provided argument, or find latest in common locations
BACKUP_FILE=${1}
if [ -z "$BACKUP_FILE" ]; then
    # Try NAS first, then local
    BACKUP_FILE=$(ls -t /mnt/nas/southspring/backups/*.sql.gz 2>/dev/null | head -1)
    if [ -z "$BACKUP_FILE" ]; then
        BACKUP_FILE=$(ls -t /opt/southspring/backups/*.sql.gz 2>/dev/null | head -1)
    fi
fi

if [ -z "$BACKUP_FILE" ]; then
    echo "❌ No backup file found!"
    exit 1
fi

echo "📀 Using backup: $BACKUP_FILE"

mysql -e "CREATE DATABASE IF NOT EXISTS southspring CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
gunzip < "$BACKUP_FILE" | mysql southspring

# -----------------------------------------------------------------------------
# 7. Configure Database User (use same credentials as original or prompt)
# -----------------------------------------------------------------------------
# You may need to retrieve the password from a secure store.
# For this script, we assume the .env file exists in the backup.
DB_PASSWORD=$(grep DB_PASSWORD /opt/southspring/backend/.env 2>/dev/null | cut -d'=' -f2)
if [ -z "$DB_PASSWORD" ]; then
    DB_PASSWORD="SouthSpringTemporary2024!"
    echo "⚠️ Using temporary database password. Update .env manually."
fi

mysql -e "CREATE USER IF NOT EXISTS 'southspring_app'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';"
mysql -e "GRANT SELECT, INSERT, UPDATE, DELETE ON southspring.* TO 'southspring_app'@'localhost';"

# -----------------------------------------------------------------------------
# 8. Configure Nginx
# -----------------------------------------------------------------------------
echo "🌐 Configuring Nginx..."
cp /opt/southspring/scripts/nginx.conf /etc/nginx/sites-available/southspring
ln -sf /etc/nginx/sites-available/southspring /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl restart nginx

# -----------------------------------------------------------------------------
# 9. Generate SSL Certificate
# -----------------------------------------------------------------------------
echo "🔐 Generating SSL certificate..."
mkdir -p /etc/ssl/certs /etc/ssl/private
openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout /etc/ssl/private/southspring.key \
    -out /etc/ssl/certs/southspring.crt \
    -subj "/C=ET/ST=Addis Ababa/L=Addis Ababa/O=South Spring/CN=southspring.local"
chmod 600 /etc/ssl/private/southspring.key

# -----------------------------------------------------------------------------
# 10. Install and Start systemd Service
# -----------------------------------------------------------------------------
echo "🔧 Installing systemd service..."
cp /opt/southspring/systemd/southspring-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable southspring-api
systemctl start southspring-api

# -----------------------------------------------------------------------------
# 11. Re-enable Backup Timer
# -----------------------------------------------------------------------------
echo "💾 Re-enabling backup timer..."
cp /opt/southspring/scripts/backup.sh /opt/southspring/scripts/
chmod +x /opt/southspring/scripts/backup.sh
cp /opt/southspring/systemd/southspring-backup.service /etc/systemd/system/
cp /opt/southspring/systemd/southspring-backup.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable southspring-backup.timer
systemctl start southspring-backup.timer

# -----------------------------------------------------------------------------
# 12. Final Summary
# -----------------------------------------------------------------------------
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))
MINUTES=$((DURATION / 60))
SECONDS=$((DURATION % 60))

SERVER_IP=$(hostname -I | awk '{print $1}')
echo ""
echo "✅ Recovery complete!"
echo "⏱️ Recovery Time: ${MINUTES}m ${SECONDS}s"
echo "📍 Access at: https://${SERVER_IP}"
echo "=========================================="