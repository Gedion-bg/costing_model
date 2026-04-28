
# Production Deployment Runbook
## South Spring Suite v3.0 – Installation & Configuration Guide

**Document ID:** DEP‑RUN‑001  
**Version:** 1.0  
**Status:** Final – Ready for Production Deployment  
**Primary Audience:** Plant IT Support, Lead Architect

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Before You Begin: Prerequisites](#2-before-you-begin-prerequisites)
3. [Step 1: Prepare the Server](#3-step-1-prepare-the-server)
4. [Step 2: Install the South Spring Suite](#4-step-2-install-the-south-spring-suite)
5. [Step 3: Configure the Database](#5-step-3-configure-the-database)
6. [Step 4: Configure the Web Server (Nginx)](#6-step-4-configure-the-web-server-nginx)
7. [Step 5: Start the Application Service](#7-step-5-start-the-application-service)
8. [Step 6: Set Up Automated Backups](#8-step-6-set-up-automated-backups)
9. [Step 7: Verify the Installation](#9-step-7-verify-the-installation)
10. [Step 8: Create User Accounts](#10-step-8-create-user-accounts)
11. [Troubleshooting Common Issues](#11-troubleshooting-common-issues)
12. [Post‑Deployment Checklist](#12-post-deployment-checklist)

---

## 1. Introduction

This runbook provides the complete, step‑by‑step procedure for installing the **South Spring Suite v3.0** on a production server. By following these instructions, you will:

- Install all required software (Node.js, MySQL, Nginx).
- Deploy the application code.
- Configure the system to start automatically on boot.
- Set up automated 15‑minute backups.
- Verify that the system is fully operational.

**Estimated Time:** 45–60 minutes for a fresh server.

**Important:** All commands in this document assume you are logged in as a user with `sudo` privileges. Commands that start with `$` can be run as a normal user. Commands that start with `#` must be run as the `root` user or with `sudo`.

---

## 2. Before You Begin: Prerequisites

Ensure you have the following ready before starting:

| Requirement | Details |
| :--- | :--- |
| **Server Hardware** | Ubuntu 22.04 LTS installed, minimum 16 GB RAM, 4 CPU cores, 100 GB free disk space. |
| **Static IP Address** | The server must have a fixed IP address on the plant network. |
| **Network Access** | The server must be accessible from computers on the local network on ports 80 (HTTP) and 443 (HTTPS). |
| **Git Repository Access** | The server must be able to clone the South Spring Suite code repository (or you have a USB drive with the code). |
| **NAS or Backup Location** | A Network Attached Storage (NAS) device mounted at `/mnt/nas` (optional but strongly recommended). If not available, backups will be stored locally. |
| **South Spring Source Code** | The complete project folder, either cloned from Git or copied from a USB drive. |

---

## 3. Step 1: Prepare the Server

First, update the server's package list and install essential tools.

```bash
# Update the package list
sudo apt update

# Upgrade all existing packages (optional but recommended)
sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl git wget unzip build-essential
```

### 3.1 Set the Correct Timezone

Set the server's timezone to Addis Ababa (East Africa Time) to ensure all timestamps are correct.

```bash
sudo timedatectl set-timezone Africa/Addis_Ababa
```

Verify the setting:

```bash
timedatectl
```

---

## 4. Step 2: Install the South Spring Suite

The easiest way to install everything is to use the automated installation script included in the project.

### 4.1 Option A: Install Using the Automated Script (Recommended)

If you have the complete project folder, navigate to the `scripts/` directory and run the installer.

```bash
# Navigate to the project folder
cd /path/to/South_Spring

# Run the installer (as root)
sudo bash scripts/install.sh
```

The script will automatically:
- Install Node.js 20 LTS, MySQL 8.0, and Nginx.
- Create a dedicated system user `southspring`.
- Set up the directory structure at `/opt/southspring`.
- Install all backend and frontend dependencies.
- Build the frontend for production.
- Configure the database and import the initial schema.
- Set up the `systemd` service for the backend API.
- Configure Nginx as a reverse proxy.

**After the script completes, skip to Step 5.**

### 4.2 Option B: Manual Installation (If Script Cannot Be Used)

If you cannot use the automated script, follow these manual steps.

#### Install Node.js 20 LTS

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

Verify installation:

```bash
node -v   # Should show v20.x.x
npm -v    # Should show 10.x.x
```

#### Install MySQL 8.0

```bash
sudo apt install -y mysql-server
sudo systemctl enable mysql
sudo systemctl start mysql
```

Run the security wizard:

```bash
sudo mysql_secure_installation
```

Answer the prompts as follows:
- `VALIDATE PASSWORD COMPONENT` → `N` (No)
- `Remove anonymous users?` → `Y`
- `Disallow root login remotely?` → `Y`
- `Remove test database?` → `Y`
- `Reload privilege tables?` → `Y`

#### Install Nginx

```bash
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

#### Create the Application Directory

```bash
sudo mkdir -p /opt/southspring
sudo useradd -r -s /bin/false southspring
sudo chown -R southspring:southspring /opt/southspring
```

#### Copy the Project Files

Copy the entire `South_Spring` folder to `/opt/southspring`. If using Git:

```bash
sudo git clone <repository-url> /opt/southspring
```

If using a USB drive:

```bash
sudo cp -r /media/usb/South_Spring /opt/southspring
```

#### Install Backend Dependencies

```bash
cd /opt/southspring/backend
sudo -u southspring npm ci --production
```

#### Build the Frontend

```bash
cd /opt/southspring/frontend
sudo -u southspring npm ci
sudo -u southspring npm run build
```

#### Copy Frontend Files to Web Directory

```bash
sudo mkdir -p /var/www/southspring
sudo cp -r /opt/southspring/frontend/dist/* /var/www/southspring/
sudo chown -R www-data:www-data /var/www/southspring
```

---

## 5. Step 3: Configure the Database

### 5.1 Create the Database and Application User

Log in to MySQL as root:

```bash
sudo mysql
```

Run the following SQL commands. **Replace `'StrongPasswordHere'` with a secure password and record it.**

```sql
CREATE DATABASE southspring CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'southspring_app'@'localhost' IDENTIFIED BY 'StrongPasswordHere';
GRANT SELECT, INSERT, UPDATE, DELETE ON southspring.* TO 'southspring_app'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### 5.2 Import the Database Schema and Seed Data

```bash
sudo mysql southspring < /opt/southspring/database/09_Database_Schema_v1.0.sql
```

Verify that the tables were created:

```bash
sudo mysql -e "SHOW TABLES FROM southspring;"
```

You should see a list of 23 tables.

---

## 6. Step 4: Configure the Web Server (Nginx)

### 6.1 Create the Nginx Configuration File

Create a new file:

```bash
sudo nano /etc/nginx/sites-available/southspring
```

Paste the following configuration. **Replace `southspring.local` with your server's actual IP address or hostname if needed.**

```nginx
server {
    listen 80;
    server_name _;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name _;

    # SSL Certificate (self-signed for intranet)
    ssl_certificate /etc/ssl/certs/southspring.crt;
    ssl_certificate_key /etc/ssl/private/southspring.key;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;

    root /var/www/southspring;
    index index.html;

    # API Proxy
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
    }

    # React SPA Fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Upload Limit for Peachtree Files
    client_max_body_size 50M;
}
```

Save the file (`Ctrl+O`, then `Enter`) and exit (`Ctrl+X`).

### 6.2 Generate a Self‑Signed SSL Certificate

```bash
sudo mkdir -p /etc/ssl/certs /etc/ssl/private
sudo openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
    -keyout /etc/ssl/private/southspring.key \
    -out /etc/ssl/certs/southspring.crt \
    -subj "/C=ET/ST=Addis Ababa/L=Addis Ababa/O=South Spring/CN=southspring.local"
sudo chmod 600 /etc/ssl/private/southspring.key
```

### 6.3 Enable the Site and Restart Nginx

```bash
sudo ln -s /etc/nginx/sites-available/southspring /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 7. Step 5: Start the Application Service

### 7.1 Create the Environment Configuration File

```bash
sudo cp /opt/southspring/backend/.env.example /opt/southspring/backend/.env
sudo nano /opt/southspring/backend/.env
```

Update the following values:

```env
PORT=3001
NODE_ENV=production

DB_HOST=localhost
DB_PORT=3306
DB_USER=southspring_app
DB_PASSWORD=StrongPasswordHere   # The password you set in Step 5.1
DB_NAME=southspring

JWT_SECRET=GenerateARandomStringHereAtLeast64CharactersLong
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

LOG_LEVEL=info
LOG_DIR=/opt/southspring/logs

ALLOWED_ORIGIN=https://southspring.local
```

**Important:** Generate a strong, random `JWT_SECRET`. You can use this command:

```bash
openssl rand -base64 64
```

### 7.2 Create the systemd Service File

```bash
sudo nano /etc/systemd/system/southspring-api.service
```

Paste the following:

```ini
[Unit]
Description=South Spring Suite API Server
After=network.target mysql.service
Wants=mysql.service

[Service]
Type=simple
User=southspring
Group=southspring
WorkingDirectory=/opt/southspring/backend
Environment=NODE_ENV=production
EnvironmentFile=/opt/southspring/backend/.env
ExecStart=/usr/bin/node /opt/southspring/backend/src/index.js
Restart=on-failure
RestartSec=10
StandardOutput=append:/opt/southspring/logs/api.log
StandardError=append:/opt/southspring/logs/api-error.log

[Install]
WantedBy=multi-user.target
```

Save and exit.

### 7.3 Start and Enable the Service

```bash
sudo mkdir -p /opt/southspring/logs
sudo chown -R southspring:southspring /opt/southspring/logs
sudo systemctl daemon-reload
sudo systemctl enable southspring-api
sudo systemctl start southspring-api
```

Check that the service is running:

```bash
sudo systemctl status southspring-api
```

You should see `active (running)` in green.

---

## 8. Step 6: Set Up Automated Backups

### 8.1 Create the Backup Script

```bash
sudo nano /opt/southspring/scripts/backup.sh
```

Paste the following. **Replace `StrongPasswordHere` with the database password.**

```bash
#!/bin/bash
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/opt/southspring/backups"
DB_NAME="southspring"
DB_USER="southspring_app"
DB_PASS="StrongPasswordHere"
NAS_PATH="/mnt/nas/southspring/backups"

mkdir -p "$BACKUP_DIR"
mysqldump -u "$DB_USER" -p"$DB_PASS" --single-transaction --routines --triggers "$DB_NAME" | gzip > "$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz"

# Copy to NAS if mounted
if [ -d "$NAS_PATH" ]; then
    cp "$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz" "$NAS_PATH/"
fi

# Keep only the last 7 days of backups (672 files for 15-minute backups)
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +7 -delete
```

Make the script executable:

```bash
sudo chmod +x /opt/southspring/scripts/backup.sh
```

### 8.2 Create the systemd Service and Timer

Create the service file:

```bash
sudo nano /etc/systemd/system/southspring-backup.service
```

Paste:

```ini
[Unit]
Description=South Spring Database Backup
After=mysql.service

[Service]
Type=oneshot
User=root
ExecStart=/opt/southspring/scripts/backup.sh
```

Create the timer file:

```bash
sudo nano /etc/systemd/system/southspring-backup.timer
```

Paste:

```ini
[Unit]
Description=Run South Spring backup every 15 minutes
Requires=southspring-backup.service

[Timer]
OnCalendar=*:0/15
Unit=southspring-backup.service

[Install]
WantedBy=timers.target
```

Enable and start the timer:

```bash
sudo systemctl daemon-reload
sudo systemctl enable southspring-backup.timer
sudo systemctl start southspring-backup.timer
```

Verify the timer is active:

```bash
sudo systemctl list-timers | grep southspring
```

---

## 9. Step 7: Verify the Installation

### 9.1 Check API Health

From the server itself, run:

```bash
curl http://localhost:3001/api/health
```

You should see a response like:

```json
{"status":"healthy","database":"connected","timestamp":"2026-04-15T10:30:00.000Z","uptime":60}
```

### 9.2 Access the Application from a Browser

From a computer on the same network, open a web browser and go to:

```
https://<server-ip-address>
```

You should see the South Spring Suite login page. (You may need to accept the self‑signed certificate warning.)

### 9.3 Test Login

Log in using the default credentials (created in the database seed). **These must be changed immediately.**

| Username | Default Password |
| :--- | :--- |
| `ceo` | `ChangeMe123!` |

---

## 10. Step 8: Create User Accounts

After logging in as `ceo`, navigate to the **Admin / User Management** screen and change the default passwords for all accounts.

| Username | Role | Recommended Action |
| :--- | :--- | :--- |
| `ceo` | EXECUTIVE | Change password immediately. |
| `finance` | FINANCE | Change password and provide to Finance Manager. |
| `plant` | PLANT | Change password and provide to Plant Lead. |
| `auditor` | AUDITOR | Change password and provide to external auditor if needed. |

---

## 11. Troubleshooting Common Issues

| Symptom | Likely Cause | Solution |
| :--- | :--- | :--- |
| **"502 Bad Gateway"** in browser | The backend API is not running. | Check `sudo systemctl status southspring-api`. Look at logs in `/opt/southspring/logs/api-error.log`. |
| **Database connection error** | Wrong password in `.env` or MySQL not running. | Verify MySQL is active: `sudo systemctl status mysql`. Check `.env` password matches the one set in Step 5.1. |
| **Login fails with default credentials** | Seed data did not import correctly. | Re‑run the schema import: `sudo mysql southspring < /opt/southspring/database/09_Database_Schema_v1.0.sql`. |
| **Backups not appearing** | Timer not started or NAS not mounted. | Check timer: `sudo systemctl list-timers`. Test script manually: `sudo /opt/southspring/scripts/backup.sh`. |
| **Cannot access from other computers** | Firewall blocking ports. | Allow HTTPS: `sudo ufw allow 443/tcp`. If using local firewall, ensure port 443 is open. |

---

## 12. Post‑Deployment Checklist

Complete this checklist after installation to ensure everything is ready for production use.

| # | Item | Verified By | Date |
| :--- | :--- | :--- | :--- |
| 1 | Server timezone set to Africa/Addis_Ababa. | | |
| 2 | `southspring-api` service is running and enabled. | | |
| 3 | Nginx is running and serving the application on HTTPS. | | |
| 4 | Self‑signed SSL certificate is installed. | | |
| 5 | Database schema imported and tables verified. | | |
| 6 | Backup timer is active and a test backup succeeded. | | |
| 7 | Default user passwords have been changed. | | |
| 8 | CEO can log in and view the dashboard. | | |
| 9 | Finance Manager can log in and access the Reconciliation page. | | |
| 10 | Plant Lead can log in on a tablet and access the Plant page. | | |
| 11 | Server is connected to UPS and will shut down gracefully on power loss. | | |
| 12 | A printed copy of the **Survival Runbook** is stored in the server room. | | |

---

**End of Deployment Runbook v1.0**
```
