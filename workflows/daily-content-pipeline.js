#!/usr/bin/env node
/**
 * Daily Content Pipeline — standalone runner for the YouTube Automation Agent.
 *
 * Runs the 7 agents in order (strategy -> script -> thumbnail -> seo ->
 * production -> staging) and STAGES the result for publishing. It does NOT
 * upload to YouTube. Publishing requires the user's explicit approval
 * (run `npm run agent:publishing -- --confirm` or `processPublishQueue`).
 *
 * Usage:
 *   node workflows/daily-content-pipeline.js           # generate + stage
 *   node workflows/daily-content-pipeline.js --dry-run # no AI calls, test wiring
 *
 * Requires: .env (OPENAI_API_KEY etc) and config/credentials.json.
 */
'use strict';

require('dotenv').config();
const { Logger } = require('../utils/logger');
const { Database } = require('../database/db');
const { CredentialManager } = require('../utils/credential-manager');
const { ContentStrategyAgent } = require('../agents/content-strategy-agent');
const { ScriptWriterAgent } = require('../agents/script-writer-agent');
const { ThumbnailDesignerAgent } = require('../agents/thumbnail-designer-agent');
const { SEOOptimizerAgent } = require('../agents/seo-optimizer-agent');
const { ProductionManagementAgent } = require('../agents/production-management-agent');
const { PublishingSchedulingAgent } = require('../agents/publishing-scheduling-agent');
const { AnalyticsOptimizationAgent } = require('../agents/analytics-optimization-agent');

const DRY_RUN = process.argv.includes('--dry-run');
const log = new Logger('DailyPipeline');

async function main() {
  log.info('=== Daily Content Pipeline ===');

  const db = new Database();
  await db.initialize();
  const credentials = new CredentialManager();
  await credentials.initialize();

  const agents = {
    strategy: new ContentStrategyAgent(db, credentials),
    scriptWriter: new ScriptWriterAgent(db, credentials),
    thumbnailDesigner: new ThumbnailDesignerAgent(db, credentials),
    seoOptimizer: new SEOOptimizerAgent(db, credentials),
    production: new ProductionManagementAgent(db, credentials),
    publishing: new PublishingSchedulingAgent(db, credentials),
    analytics: new AnalyticsOptimizationAgent(db, credentials),
  };

  await agents.strategy.initialize();
  await agents.scriptWriter.initialize();
  await agents.thumbnailDesigner.initialize();
  await agents.seoOptimizer.initialize();
  await agents.production.initialize();
  await agents.publishing.initialize();
  await agents.analytics.initialize();

  if (DRY_RUN) {
    log.success('DRY RUN — agents initialized, no AI calls made. Wiring OK.');
    return;
  }

  const strategy = await agents.strategy.generateContentStrategy();
  log.info('Strategy: ' + (strategy.topic || 'n/a'));

  const script = await agents.scriptWriter.generateScript(strategy);
  log.info('Script: ' + (script.title || 'n/a'));

  const thumbnail = await agents.thumbnailDesigner.generateThumbnail(script);
  log.info('Thumbnail generated');

  const seo = await agents.seoOptimizer.optimize(script, strategy);
  log.info('SEO optimized');

  const production = await agents.production.processContent({ strategy, script, thumbnail, seo });
  log.info('Production: ' + (production.id || 'n/a'));

  await agents.publishing.scheduleContent(production);
  log.success('CONTENT STAGED — not published. Approve via publishing agent to upload.');
}

main().catch((e) => {
  log.error('Pipeline failed: ' + (e && e.message ? e.message : e));
  process.exit(1);
});
