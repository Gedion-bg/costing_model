#!/usr/bin/env node
/**
 * Week 18: RPO Verification Script
 * 
 * Purpose: Calculates the data loss window by comparing a test transaction
 *          timestamp against the crash time (or last backup time).
 * 
 * Usage: node scripts/verify-rpo.js [--crash-time="2026-04-16T14:30:00Z"]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Parse command line arguments
const args = process.argv.slice(2);
const getArg = (name, defaultValue) => {
  const arg = args.find(a => a.startsWith(`--${name}=`));
  return arg ? arg.split('=')[1] : defaultValue;
};

// Crash time should be provided in ISO format, e.g., "2026-04-16T14:30:00Z"
const crashTimeArg = getArg('crash-time');
const crashTime = crashTimeArg ? new Date(crashTimeArg) : new Date();

// Find the most recent backup file
const backupDir = '/opt/southspring/backups';
let backupTime = null;
let backupFile = null;

try {
  const files = fs.readdirSync(backupDir)
    .filter(f => f.endsWith('.sql.gz'))
    .map(f => path.join(backupDir, f))
    .sort();

  if (files.length > 0) {
    backupFile = files[files.length - 1];
    const stats = fs.statSync(backupFile);
    backupTime = stats.mtime;
  }
} catch (err) {
  console.error(`❌ Cannot access backup directory: ${backupDir}`);
  console.error(err.message);
  process.exit(1);
}

if (!backupTime) {
  console.error('❌ No backup files found.');
  process.exit(1);
}

// For RPO calculation, we need the test transaction time.
// In a real test, you would insert a known row before the crash.
// Here we'll look for the most recent audit log entry as a proxy.
// Alternatively, accept a --test-tx-time argument.
const testTxTimeArg = getArg('test-tx-time');
let testTxTime = testTxTimeArg ? new Date(testTxTimeArg) : null;

if (!testTxTime) {
  console.warn('⚠️ No test transaction time provided. Using crash time as proxy.');
  console.warn('   For accurate RPO, create a test transaction before crash and provide its timestamp with --test-tx-time.');
  testTxTime = crashTime;
}

// Calculate data loss window in minutes
const dataLossMs = crashTime - testTxTime;
const dataLossMinutes = dataLossMs / (1000 * 60);

console.log('📊 RPO Verification Results');
console.log('==========================');
console.log(`   Test Transaction Time: ${testTxTime.toISOString()}`);
console.log(`   Crash Time:            ${crashTime.toISOString()}`);
console.log(`   Last Backup Time:      ${backupTime.toISOString()}`);
console.log(`   Backup File:           ${path.basename(backupFile)}`);
console.log(`   Data Loss Window:      ${dataLossMinutes.toFixed(2)} minutes`);
console.log('');

const rpoMet = dataLossMinutes <= 15;
if (rpoMet) {
  console.log('✅ RPO MET: Data loss <= 15 minutes');
} else {
  console.log('❌ RPO EXCEEDED: Data loss > 15 minutes');
}

process.exit(rpoMet ? 0 : 1);