
# Survival Runbook
## South Spring Suite v3.0 – Emergency Disaster Recovery Guide

**Document ID:** SURV‑RUN‑001  
**Version:** 1.0  
**Status:** Final – Print and Keep in Server Room  
**Primary Audience:** Plant IT Support (Emergency Use Only)

---

## 🚨 Emergency Contact Information

| Role | Name | Phone Number | Email |
| :--- | :--- | :--- | :--- |
| **Lead Architect** | [Insert Name] | [Insert Phone] | [Insert Email] |
| **Finance Manager** | [Insert Name] | [Insert Phone] | [Insert Email] |
| **Plant IT Support** | [Insert Name] | [Insert Phone] | [Insert Email] |
| **CEO** | [Insert Name] | [Insert Phone] | [Insert Email] |

---

## 1. Before an Emergency: Verify These Exist

| Item | Location | Verified? |
| :--- | :--- | :--- |
| **Cold Spare Server** (or ready‑to‑use laptop) | IT Office / Server Room | ☐ |
| **Ubuntu 22.04 LTS Installation USB** | IT Office | ☐ |
| **Printed copy of this Runbook** | Server Room Wall | ☐ |
| **Backup files accessible** (NAS or USB drive) | `/mnt/nas/southspring/backups/` or `/opt/southspring/backups/` | ☐ |
| **Database password** recorded securely | Password Manager / Safe | ☐ |

---

## 2. Scenario 1: Complete Server Failure (Hardware Dead)

**Symptoms:** The server will not power on. The South Spring Suite is completely inaccessible. No ping response.

**Your Goal:** Restore the system on new hardware within **4 hours**. Maximum acceptable data loss is **15 minutes**.

### Step 1: Declare the Emergency (Time = 0:00)

1. Note the exact current time. This starts the **4‑hour RTO clock**.
2. Immediately notify the **CEO** and **Finance Manager** that the system is down and recovery has begun.

### Step 2: Prepare Replacement Hardware (Time = 0:00 – 1:00)

1. Retrieve the **Cold Spare** machine from storage.
2. Connect it to power, monitor, keyboard, and network.
3. Insert the **Ubuntu 22.04 LTS USB stick** and boot from it.
4. Install Ubuntu with default settings. **Important:** Set the same static IP address as the old server (or update DNS).
5. Once installation is complete, log in and ensure the server has internet access (or access to the local network).

### Step 3: Mount the Backup Storage (Time = 1:00 – 1:15)

**If using a NAS:**
```bash
sudo mkdir -p /mnt/nas
sudo mount -t nfs <NAS_IP_ADDRESS>:/backups /mnt/nas
```
Replace `<NAS_IP_ADDRESS>` with the actual IP (e.g., `192.168.1.50`).

**If using a USB drive:**
```bash
sudo mkdir -p /mnt/usb
sudo mount /dev/sdb1 /mnt/usb
```

Verify you can see backup files:
```bash
ls -la /mnt/nas/southspring/backups/
```
You should see files named like `southspring_20260415_143000.sql.gz`.

### Step 4: Run the Automated Restore Script (Time = 1:15 – 1:45)

1. Copy the entire `South_Spring` project folder to the new server. If you have it on a USB drive:
   ```bash
   sudo cp -r /media/usb/South_Spring /opt/southspring
   ```
   If you need to clone from Git (requires internet):
   ```bash
   sudo git clone <repository-url> /opt/southspring
   ```

2. Navigate to the scripts folder and run the restore script:
   ```bash
   cd /opt/southspring
   sudo bash scripts/restore.sh
   ```

**What the script does automatically:**
- Installs all required software (Node.js, MySQL, Nginx).
- Creates the `southspring` system user and directory structure.
- Restores the latest database backup from the NAS or local backup folder.
- Builds the frontend and configures Nginx.
- Starts all services.

### Step 5: Verify the System (Time = 1:45 – 2:00)

1. Check that all services are running:
   ```bash
   sudo systemctl status southspring-api
   sudo systemctl status mysql
   sudo systemctl status nginx
   ```

2. Test the API health endpoint:
   ```bash
   curl http://localhost:3001/api/health
   ```
   Expected response: `{"status":"healthy","database":"connected"}`

3. From a computer on the network, open a browser and go to:
   ```
   https://<new-server-ip>
   ```
   Log in using the CEO account.

### Step 6: Finance Validation (Time = 2:00 – 2:30)

1. Ask the **Finance Manager** to log in.
2. Have them navigate to **Pillar 7 → Reconciliation** and verify that the General Ledger balance for the current month matches their records.
3. If the balance is correct, the recovery is successful.

### Step 7: Declare Recovery Complete (Time = 2:30)

1. Notify the CEO and all users that the system is back online.
2. Record the total recovery time. (Should be well under the 4‑hour target.)
3. Re‑enable the automated backup timer (the restore script should have done this, but verify):
   ```bash
   sudo systemctl enable southspring-backup.timer
   sudo systemctl start southspring-backup.timer
   sudo systemctl list-timers | grep southspring
   ```

---

## 3. Scenario 2: Database Corruption (Server Still Running)

**Symptoms:** The application loads but shows errors, missing data, or incorrect calculations. The server itself is responsive.

**Your Goal:** Restore the database from the last clean backup with minimal data loss.

### Step 1: Stop the Application

```bash
sudo systemctl stop southspring-api
```

### Step 2: Identify the Latest Backup

```bash
ls -lt /opt/southspring/backups/*.sql.gz | head -5
```
Or if using NAS:
```bash
ls -lt /mnt/nas/southspring/backups/*.sql.gz | head -5
```

Note the filename of the most recent backup (e.g., `southspring_20260415_143000.sql.gz`).

### Step 3: Restore the Database

```bash
# Drop and recreate the database (this erases corrupted data)
sudo mysql -e "DROP DATABASE IF EXISTS southspring; CREATE DATABASE southspring CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Restore from the backup file
gunzip < /path/to/backup/southspring_20260415_143000.sql.gz | sudo mysql southspring
```

### Step 4: Restart the Application

```bash
sudo systemctl start southspring-api
```

### Step 5: Verify

Log in and verify that recent data is present. Notify the Finance Manager of the recovery and confirm the data loss window.

---

## 4. Scenario 3: Accidental Deletion of a Single Table

**Symptoms:** A user reports that a specific type of data (e.g., all BOM recipes) has disappeared. Other data is intact.

**Your Goal:** Restore only the affected table from a recent backup.

### Step 1: Extract the Table from Backup

First, identify a good backup file. Then extract only the `bom_definitions` table (replace with the actual table name):

```bash
gunzip < /path/to/backup/southspring_20260415_143000.sql.gz | \
  sed -n '/CREATE TABLE `bom_definitions`/,/UNLOCK TABLES/p' > /tmp/restore_table.sql
```

### Step 2: Restore the Table

```bash
sudo mysql southspring < /tmp/restore_table.sql
```

### Step 3: Verify

Log in and confirm the missing data has returned.

---

## 5. Scenario 4: NAS Unavailable (Backup Fallback)

**Symptoms:** The NAS device is offline or unreachable. Backups are not copying to the network location.

**Your Goal:** Ensure backups continue using local storage.

**Automatic Fallback:** The `backup.sh` script is designed to always save backups to `/opt/southspring/backups/` first, and then *copy* to the NAS if available. If the NAS is offline, the local backups are still created.

**Manual Backup to USB (Daily Task if NAS is down):**

1. Insert a USB drive.
2. Mount it: `sudo mount /dev/sdb1 /mnt/usb`
3. Copy today's backups:
   ```bash
   sudo cp /opt/southspring/backups/*.sql.gz /mnt/usb/
   ```
4. Unmount: `sudo umount /mnt/usb`
5. Store the USB drive in a secure, off‑site location.

---

## 6. Essential Commands Cheat Sheet

| Task | Command |
| :--- | :--- |
| Check API service status | `sudo systemctl status southspring-api` |
| Restart API service | `sudo systemctl restart southspring-api` |
| View API logs (last 50 lines) | `sudo tail -50 /opt/southspring/logs/api.log` |
| View API error logs | `sudo tail -50 /opt/southspring/logs/api-error.log` |
| Check MySQL status | `sudo systemctl status mysql` |
| Check Nginx status | `sudo systemctl status nginx` |
| Test Nginx configuration | `sudo nginx -t` |
| Reload Nginx after config change | `sudo systemctl reload nginx` |
| List recent backups | `ls -lt /opt/southspring/backups/ \| head -10` |
| Check backup timer status | `sudo systemctl list-timers \| grep southspring` |
| Run a manual backup now | `sudo /opt/southspring/scripts/backup.sh` |
| Check disk space | `df -h` |
| Check server uptime | `uptime` |

---

## 7. Post‑Recovery Actions

After any recovery event, complete the following:

| # | Action | Completed By | Date |
| :--- | :--- | :--- | :--- |
| 1 | Verify the automated backup timer is enabled and running. | | |
| 2 | Perform a manual test backup and verify the file was created. | | |
| 3 | Inform the Finance Manager of the exact data loss window (if any). | | |
| 4 | Document the incident in the Change Control Board meeting minutes. | | |
| 5 | Replace the Cold Spare hardware if it was used. | | |
| 6 | Update any IP address or DNS changes in documentation. | | |

---

**End of Survival Runbook v1.0**

**Remember:** In an emergency, follow the steps in order. Do not panic. The system is designed to be recoverable. If you encounter a situation not covered here, call the Lead Architect immediately.
```

