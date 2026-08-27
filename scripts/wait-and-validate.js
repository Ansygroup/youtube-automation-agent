#!/usr/bin/env node
/**
 * Wait-and-validate: polls for config/tokens.json (YouTube OAuth login).
 * The moment login is detected, runs the daily content pipeline (generate +
 * stage). Publishing stays GUARDED — it will NOT upload to YouTube without
 * explicit user confirmation elsewhere. Stops after one successful run.
 *
 * Usage: node scripts/wait-and-validate.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const TOKENS = path.join(__dirname, '..', 'config', 'tokens.json');
const POLL_MS = 15000;
const MAX_MIN = 120; // stop polling after 2h if no login

let elapsed = 0;

function log(m) { console.log(`[wait-and-validate] ${new Date().toISOString()} ${m}`); }

function runPipeline() {
  log('Login detected — running daily content pipeline (generate + stage)...');
  const child = spawn('node', ['workflows/daily-content-pipeline.js'], {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
  });
  child.on('close', (code) => {
    if (code === 0) log('Pipeline completed (staged). Publishing requires explicit confirmation.');
    else log(`Pipeline exited ${code} — review logs.`);
    process.exit(0);
  });
}

function tick() {
  if (fs.existsSync(TOKENS)) {
    log('tokens.json present — triggering pipeline.');
    runPipeline();
    return;
  }
  elapsed += POLL_MS / 60000;
  if (elapsed >= MAX_MIN) {
    log(`No login within ${MAX_MIN}m — stopping. Run again after OAuth login.`);
    process.exit(0);
  }
  setTimeout(tick, POLL_MS);
}

log('Watching for YouTube OAuth login (config/tokens.json)...');
tick();
