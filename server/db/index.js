const config = require('../config');
const { LocalStore } = require('./local-store');
const { PostgresStore } = require('./postgres');

function createDatabase({ forceLocal = false, dataDir = config.DATA_DIR } = {}) {
  if (!forceLocal && config.DATABASE_URL) {
    return new PostgresStore(config.DATABASE_URL);
  }
  return new LocalStore(dataDir);
}

module.exports = { createDatabase, LocalStore, PostgresStore };
