#!/bin/bash
# =============================================================================
# South Spring Suite – Simulated Crash Script (TEST USE ONLY)
# =============================================================================
# Purpose: Simulates a catastrophic database failure for DR testing.
# WARNING: This will make MySQL appear to have lost all data.
#          Only run on a dedicated test server.
# =============================================================================

if [ "$EUID" -ne 0 ]; then
    echo "❌ This script must be run as root."
    exit 1
fi

echo "⚠️  WARNING: This script will simulate a complete database failure."
echo "   MySQL data directory will be renamed, making all databases inaccessible."
echo "   This is for DISASTER RECOVERY TESTING ONLY."
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Aborted."
    exit 0
fi

echo "🛑 Stopping services..."
systemctl stop southspring-api
systemctl stop mysql

echo "💥 Simulating disk corruption (renaming /var/lib/mysql)..."
if [ -d "/var/lib/mysql" ]; then
    mv /var/lib/mysql /var/lib/mysql_crashed_$(date +%Y%m%d_%H%M%S)
    echo "✅ MySQL data directory renamed."
else
    echo "❌ /var/lib/mysql not found."
    exit 1
fi

echo ""
echo "🚨 CRASH SIMULATED. The database is now unavailable."
echo "   Run the restore script to recover: sudo bash scripts/restore.sh"