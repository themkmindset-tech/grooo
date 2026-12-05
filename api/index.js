'use strict';

const path = require('node:path');
const { loadConfig } = require('../src/config');
const { createApp } = require('../src/app');

let appInstance = null;

function getApp() {
  if (!appInstance) {
    const config = loadConfig({ rootDir: path.resolve(__dirname, '..') });
    appInstance = createApp(config);
  }
  return appInstance;
}

module.exports = async (req, res) => {
  const app = getApp();
  return app.requestHandler(req, res);
};
