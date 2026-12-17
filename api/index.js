const dbMiddleware = require('../server/middleware/database');
const { createApp } = require('../server/app');

// ── Per-request DB connection (serverless-safe) ──

// ── Express App (shared configuration) ──
const app = createApp({ dbMiddleware });

module.exports = app;
