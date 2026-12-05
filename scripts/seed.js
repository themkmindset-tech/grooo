'use strict';

const path = require('node:path');
const { loadConfig } = require('../src/config');
const { openDatabase, runMigrations, seedListingsIfEmpty } = require('../src/db');
const { backfillListingSlugs, seedInitialSeoPages, seedInitialArticles } = require('../src/seo');
const { seedContentTopics } = require('../src/seo-topics');

const config = loadConfig();
const db = openDatabase(config.dbPath);
runMigrations(db, path.join(config.rootDir, 'migrations'));
const inserted = seedListingsIfEmpty(db);
const backfilled = backfillListingSlugs(db);
const seoInserted = seedInitialSeoPages(db);
const articlesInserted = seedInitialArticles(db);
const topicsInserted = seedContentTopics(db);
console.log(`Seed complete: ${inserted} listings, ${backfilled} slugs, ${seoInserted} SEO pages, ${articlesInserted} articles, ${topicsInserted} topics.`);
db.close();
