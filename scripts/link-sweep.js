'use strict';

const path = require('node:path');
const { loadConfig } = require('../src/config');
const { openDatabase, runMigrations } = require('../src/db');
const { runLinkSweep } = require('../src/link-checker');

(async () => {
  const config = loadConfig();
  const db = openDatabase(config.dbPath);
  runMigrations(db, path.join(config.rootDir, 'migrations'));
  const summary = await runLinkSweep(db, { limit: Number(process.argv[2] || 20) });
  console.log(JSON.stringify(summary, null, 2));
  db.close();
})();
