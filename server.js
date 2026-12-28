/**
 * CATCH v3 — Server Entrypoint
 */
const config = require('./server/config');
const { createDatabase } = require('./server/db');
const { createServerApp } = require('./server/app');
const monitor = require('./server/monitor');

let activeDb = null;

async function main() {
  const db = createDatabase();
  activeDb = db;
  await db.init();

  if (!config.HAS_ADMIN_KEY) {
    console.warn('⚠️ ADMIN_KEY env var missing or < 8 chars — Admin panel login is disabled until set.');
  }
  if (!config.ADMIN_PATH) {
    console.warn('⚠️ ADMIN_PATH env var missing — Admin panel route is disabled until set.');
  }
  if (!config.HAS_TURN) {
    console.warn('ℹ️ TURN_URLS not set — WebRTC voice chat uses STUN only (add TURN_* vars for reliable 4G NAT traversal).');
  }

  const { server } = createServerApp({ db });
  server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`🃏 CATCH v3 Server listening on :${config.PORT} (DB: ${db.adapterName})`);
  });

  const shutdown = async (signal) => {
    console.log(`🛑 Received ${signal}, flushing DB and shutting down gracefully...`);
    try { await db.flush(); } catch (e) {}
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('uncaughtException', (err) => {
  monitor.recordError('uncaughtException', err);
  console.error('💥 FATAL UNCAUGHT EXCEPTION:', err);
  Promise.resolve(activeDb?.flush?.()).finally(() => process.exit(1));
});
process.on('unhandledRejection', (reason) => {
  monitor.recordError('unhandledRejection', reason instanceof Error ? reason : new Error(String(reason)));
  console.error('💥 UNHANDLED REJECTION:', reason);
});

main().catch((err) => {
  console.error('💥 Server failed to start:', err);
  process.exit(1);
});
