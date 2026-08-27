#!/usr/bin/env node
/**
 * Weekly Strategy Review — standalone runner for the YouTube Automation Agent.
 *
 * Pulls performance analytics for published videos, summarizes what's working,
 * and proposes next-week topics. READ-ONLY: does not generate or publish.
 *
 * Usage:
 *   node workflows/weekly-strategy-review.js
 *   node workflows/weekly-strategy-review.js --dry-run   # skip analytics API calls
 */
'use strict';

require('dotenv').config();
const { Logger } = require('../utils/logger');
const { Database } = require('../database/db');
const { CredentialManager } = require('../utils/credential-manager');
const { AnalyticsOptimizationAgent } = require('../agents/analytics-optimization-agent');
const { ContentStrategyAgent } = require('../agents/content-strategy-agent');

const DRY_RUN = process.argv.includes('--dry-run');
const log = new Logger('WeeklyReview');

async function main() {
  log.info('=== Weekly Strategy Review ===');

  const db = new Database();
  await db.initialize();
  const credentials = new CredentialManager();
  await credentials.initialize();

  const analytics = new AnalyticsOptimizationAgent(db, credentials);
  const strategy = new ContentStrategyAgent(db, credentials);

  if (DRY_RUN) {
    log.success('DRY RUN — agents wired. (Skipping analytics init; needs YouTube tokens to fully init.)');
    return;
  }

  await analytics.initialize();

  // Review last 7 days of published content
  const history = await db.getContentHistory(7);
  log.info(`Reviewing ${history.length} items from the last 7 days`);

  for (const item of history) {
    if (item.youtubeId) {
      const perf = await analytics.analyzeVideoPerformance(item.youtubeId);
      log.info(`  ${item.title}: ${perf.views || 0} views, ${perf.engagement || 0} engagement`);
    }
  }

  const nextTopics = await strategy.recommendNextTopics();
  log.success('Weekly review complete. Proposed topics: ' + (nextTopics || 'see logs'));
}

main().catch((e) => {
  log.error('Weekly review failed: ' + (e && e.message ? e.message : e));
  process.exit(1);
});
