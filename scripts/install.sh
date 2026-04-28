#!/bin/bash
# =============================================================================
# South Spring Suite v3.0 – Production Installer
# =============================================================================
# Purpose: Transforms a fresh Ubuntu 22.04 server into a fully operational
#          South Spring Suite environment.
# Usage:   sudo bash install.sh
# =============================================================================

set -e  # Exit immediately if any command fails

# -----------------------------------------------------------------------------
# 1. Pre-flight Checks
# -----------------------------------------------------------------------------
if [ "$EUID" -ne 0 ]; then
    echo "❌ This script must be run as root. Use: sudo bash install.sh"
    exit 1
fi

echo "🚀 South Spring Suite v3.0 – Production Installer"
echo "=================================================="
echo "This script will install all dependencies and configure the system."
echo "Estimated time: 10-15 minutes on a fresh server."
echo ""

# -----------------------------------------------------------------------------
# 2. System Update & Essential Tools
# -----------------------------------------------------------------------------
echo "📦 Updating system packages..."
apt update && apt upgrade -y

echo "📦 Installing essential tools..."
apt install -y curl git wget unzip build-essential gnupg lsb-release ca-certificates

# -----------------------------------------------------------------------------
# 3. Install Node.js 20 LTS
# -----------------------------------------------------------------------------
echo "📦 Installing Node.js 20 LTS..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt install -y nodejs
fi
echo "✅ Node.js $(node -v) installed."

# -----------------------------------------------------------------------------
# 4. Install MySQL 8.0
# -----------------------------------------------------------------------------
echo "📦 Installing MySQL 8.0..."
if ! command -v mysql &> /dev/null; then
    apt install -y mysql-server
    systemctl enable mysql
    systemctl start mysql
fi
echo "✅ MySQL $(mysql --version | awk '{print $3}') installed."

# Secure MySQL installation (non-interactive equivalent)
echo "🔒 Securing MySQL..."
mysql -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'SouthSpringRoot2024!';" || true
mysql -e "DELETE FROM mysql.user WHERE User='';" || true
mysql -e "DELETE FROM mysql.user WHERE User='root' AND Host NOT IN ('localhost', '127.0.0.1', '::1');" || true
mysql -e "DROP DATABASE IF EXISTS test;" || true
mysql -e "DELETE FROM mysql.db WHERE Db='test' OR Db='test\\_%';" || true
mysql -e "FLUSH PRIVILEGES;" || true

# -----------------------------------------------------------------------------
# 5. Install Nginx
# -----------------------------------------------------------------------------
echo "📦 Installing Nginx..."
if ! command -v nginx &> /dev/null; then
    apt install -y nginx
    systemctl enable nginx
    systemctl start nginx
fi
echo "✅ Nginx $(nginx -v 2>&1 | cut -d'/' -f2) installed."

# -----------------------------------------------------------------------------
# 6. Create Application User and Directory Structure
# -----------------------------------------------------------------------------
echo "👤 Creating application user 'southspring'..."
if ! id "southspring" &>/dev/null; then
    useradd -r -s /bin/false southspring
fi

echo "📁 Creating directory structure..."
mkdir -p /opt/southspring/{backend,frontend/dist,scripts,logs,uploads,backups}
chown -R southspring:southspring /opt/southspring

# -----------------------------------------------------------------------------
# 7. Clone or Copy Application Code
# -----------------------------------------------------------------------------
echo "📥 Deploying application code..."
# Option 1: Copy from current directory (if running from within the repo)
# Option 2: Clone from Git (uncomment the line below and set your repo URL)
# git clone https://github.com/your-org/southspring-suite.git /opt/southspring

# For this script, we assume the repository is already at /opt/southspring
# or you can manually copy it before running the script.
if [ ! -f "/opt/southspring/backend/package.json" ]; then
    echo "⚠️ Application code not found at /opt/southspring."
    echo "   Please copy the full South_Spring folder to /opt/southspring and re-run."
    exit 1
fi

# -----------------------------------------------------------------------------
# 8. Install Backend Dependencies
# -----------------------------------------------------------------------------
echo "📦 Installing backend dependencies..."
cd /opt/southspring/backend
sudo -u southspring npm ci --production

# -----------------------------------------------------------------------------
# 9. Build Frontend
# -----------------------------------------------------------------------------
echo "🎨 Building frontend..."
cd /opt/southspring/frontend
sudo -u southspring npm ci
sudo -u southspring npm run build

# Copy built files to web root
echo "📁 Copying frontend to /var/www/southspring..."
mkdir -p /var/www/southspring
cp -r /opt/southspring/frontend/dist/* /var/www/southspring/
chown -R www-data:www-data /var/www/southspring

# -----------------------------------------------------------------------------
# 10. Configure MySQL Database
# -----------------------------------------------------------------------------
echo "🗄️ Configuring database..."

# Generate a random password for the application user
DB_PASSWORD=$(openssl rand -base64 18)

# Create database and user
mysql -e "CREATE DATABASE IF NOT EXISTS southspring CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -e "CREATE USER IF NOT EXISTS 'southspring_app'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';"
mysql -e "GRANT SELECT, INSERT, UPDATE, DELETE ON southspring.* TO 'southspring_app'@'localhost';"
mysql -e "FLUSH PRIVILEGES;"

# Import schema and seed data
mysql southspring < /opt/southspring/database/001_initial_schema.sql

echo "✅ Database configured. Application password: ${DB_PASSWORD}"
echo "   (Save this password – it will be needed for the .env file.)"

# -----------------------------------------------------------------------------
# 11. Configure Environment Variables
# -----------------------------------------------------------------------------
echo "⚙️ Creating environment file..."
JWT_SECRET=$(openssl rand -base64 64)

cat > /opt/southspring/backend/.env << EOF
# Server
PORT=3001
NODE_ENV=production

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=southspring_app
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=southspring

# JWT
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Logging
LOG_LEVEL=info
LOG_DIR=/opt/southspring/logs

# CORS (update with your actual domain/IP if accessing remotely)
ALLOWED_ORIGIN=https://southspring.local
EOF

chown southspring:southspring /opt/southspring/backend/.env
chmod 600 /opt/southspring/backend/.env

# -----------------------------------------------------------------------------
# 12. Generate SSL Certificate (Self-Signed)
# -----------------------------------------------------------------------------
echo "🔐 Generating self-signed SSL certificate..."
mkdir -p /etc/ssl/certs /etc/ssl/private
openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout /etc/ssl/private/southspring.key \
    -out /etc/ssl/certs/southspring.crt \
    -subj "/C=ET/ST=Addis Ababa/L=Addis Ababa/O=South Spring/CN=southspring.local"
chmod 600 /etc/ssl/private/southspring.key

# -----------------------------------------------------------------------------
# 13. Configure Nginx
# -----------------------------------------------------------------------------
echo "🌐 Configuring Nginx..."
cp /opt/southspring/scripts/nginx.conf /etc/nginx/sites-available/southspring
ln -sf /etc/nginx/sites-available/southspring /etc/nginx/sites-enabled/
# Remove default site if present
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

# -----------------------------------------------------------------------------
# 14. Install systemd Service for API
# -----------------------------------------------------------------------------
echo "🔧 Installing systemd service for API..."
cp /opt/southspring/systemd/southspring-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable southspring-api
systemctl start southspring-api

# -----------------------------------------------------------------------------
# 15. Set Up Automated Backups
# -----------------------------------------------------------------------------
echo "💾 Configuring automated backups..."
mkdir -p /opt/southspring/backups
cp /opt/southspring/scripts/backup.sh /opt/southspring/scripts/
chmod +x /opt/southspring/scripts/backup.sh

cp /opt/southspring/systemd/southspring-backup.service /etc/systemd/system/
cp /opt/southspring/systemd/southspring-backup.timer /etc/systemd/system/

# Update backup script with the correct database password
sed -i "s/DB_PASS=.*/DB_PASS=\"${DB_PASSWORD}\"/" /opt/southspring/scripts/backup.sh

systemctl daemon-reload
systemctl enable southspring-backup.timer
systemctl start southspring-backup.timer

# -----------------------------------------------------------------------------
# 16. Configure Firewall (if ufw is active)
# -----------------------------------------------------------------------------
if command -v ufw &> /dev/null; then
    echo "🔥 Configuring firewall..."
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
fi

# -----------------------------------------------------------------------------
# 17. Final Summary
# -----------------------------------------------------------------------------
SERVER_IP=$(hostname -I | awk '{print $1}')
echo ""
echo "✅ Installation complete!"
echo "=================================================="
echo "📍 Access the application at: https://${SERVER_IP}"
echo "   (Accept the self-signed certificate warning.)"
echo ""
echo "🔑 Default logins (change immediately after first login):"
echo "   CEO:      ceo      / ChangeMe123!"
echo "   Finance:  finance  / ChangeMe123!"
echo "   Plant:    plant    / ChangeMe123!"
echo "   Auditor:  auditor  / ChangeMe123!"
echo ""
echo "📁 Logs:      /opt/southspring/logs/"
echo "💾 Backups:   /opt/southspring/backups/"
echo "🔧 Service:   sudo systemctl status southspring-api"
echo "=================================================="