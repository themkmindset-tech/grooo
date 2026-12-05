'use strict';

const { loadConfig } = require('./src/config');
const { createApp } = require('./src/app');
const logger = require('./src/logger');

let appInstance = null;

try {
  const config = loadConfig();
  appInstance = createApp(config);

  appInstance.server.listen(config.port, config.host, () => {
    logger.info('Join Group Link server started', {
      url: `http://${config.host}:${config.port}`,
      adminUrl: `http://${config.host}:${config.port}/admin`,
      env: config.nodeEnv
    });
  });
} catch (err) {
  logger.error('Fatal startup error', { error: err.message });
  process.exit(1);
}

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Shutting down gracefully', { signal });

  const forceTimer = setTimeout(() => {
    logger.warn('Forced exit after shutdown timeout');
    process.exit(1);
  }, 5000);
  forceTimer.unref();

  if (appInstance) {
    await appInstance.close();
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { error: err.message, stack: err.stack });
  shutdown('uncaughtException');
});
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) });
});
