#!/usr/bin/env node
/**
 * Week 16: Frontend Performance Audit with Lighthouse
 * 
 * Purpose: Verify that the dashboard meets the <1.5s First Contentful Paint (FCP)
 * target and overall performance budget.
 * 
 * Usage: node scripts/lighthouse.js [--url=http://localhost:5173] [--output=html]
 */

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const getArg = (name, defaultValue) => {
  const arg = args.find(a => a.startsWith(`--${name}=`));
  return arg ? arg.split('=')[1] : defaultValue;
};

const TARGET_URL = getArg('url', 'http://localhost:5173');
const OUTPUT_FORMAT = getArg('output', 'html');

async function runLighthouse() {
  // Dynamic import for lighthouse v10+
  const lighthouseModule = await import('lighthouse');
  const lighthouse = lighthouseModule.default;
  const chromeLauncher = await import('chrome-launcher');

  console.log(`🚀 Launching Chrome and auditing ${TARGET_URL}...\n`);

  const chrome = await chromeLauncher.launch({ 
    chromeFlags: ['--headless', '--disable-gpu', '--no-sandbox'] 
  });
  
  const options = {
    logLevel: 'info',
    output: OUTPUT_FORMAT,
    onlyCategories: ['performance'],
    port: chrome.port,
    throttling: {
      rttMs: 40,
      throughputKbps: 10 * 1024,
      cpuSlowdownMultiplier: 1,
    },
  };

  const runnerResult = await lighthouse(TARGET_URL, options);
  const report = runnerResult.report;

  // Save report
  const reportDir = path.join(__dirname, '../reports');
  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(reportDir, `lighthouse-${timestamp}.${OUTPUT_FORMAT}`);
  fs.writeFileSync(reportPath, report);

  // Extract key metrics
  const metrics = runnerResult.lhr.audits;
  const fcp = metrics['first-contentful-paint'].numericValue;
  const lcp = metrics['largest-contentful-paint'].numericValue;
  const tti = metrics['interactive'].numericValue;
  const tbt = metrics['total-blocking-time'].numericValue;
  const cls = metrics['cumulative-layout-shift'].numericValue;
  const score = runnerResult.lhr.categories.performance.score * 100;

  console.log('📊 Lighthouse Performance Results:');
  console.log(`   Performance Score:      ${score.toFixed(0)}/100`);
  console.log(`   First Contentful Paint: ${fcp.toFixed(0)} ms (target <1500ms)`);
  console.log(`   Largest Contentful Paint: ${lcp.toFixed(0)} ms`);
  console.log(`   Time to Interactive:    ${tti.toFixed(0)} ms`);
  console.log(`   Total Blocking Time:    ${tbt.toFixed(0)} ms`);
  console.log(`   Cumulative Layout Shift: ${cls.toFixed(3)}`);

  const fcpPass = fcp < 1500;
  console.log(`\n${fcpPass ? '✅ PASS' : '❌ FAIL'}: FCP ${fcp.toFixed(0)}ms (target <1500ms)`);

  console.log(`\n📄 Report saved to ${reportPath}`);

  await chrome.kill();

  process.exit(fcpPass ? 0 : 1);
}

runLighthouse().catch(console.error);