/**
 * Lightweight in-process error + report monitoring.
 * No external accounts/services: last N entries kept in memory,
 * summary exposed on /health, details behind admin auth only.
 * Entries reset on restart (Railway logs keep the console copies).
 */

const MAX_ENTRIES = 50;
const errors = [];
const reports = [];
const startedAt = Date.now();

function clean(value, max) {
  return String(value == null ? '' : value).slice(0, max);
}

function recordError(source, err) {
  const entry = {
    at: new Date().toISOString(),
    source: clean(source, 40),
    message: clean(err && err.message ? err.message : err, 300),
    stack: clean(err && err.stack ? err.stack.split('\n').slice(0, 4).join('\n') : '', 600)
  };
  errors.push(entry);
  if (errors.length > MAX_ENTRIES) errors.splice(0, errors.length - MAX_ENTRIES);
  return entry;
}

function recordReport(report) {
  const entry = {
    at: new Date().toISOString(),
    reporterName: clean(report && report.reporterName, 40),
    reporterUserId: report && report.reporterUserId ? Number(report.reporterUserId) : null,
    targetName: clean(report && report.targetName, 40),
    targetUserId: report && report.targetUserId ? Number(report.targetUserId) : null,
    roomCode: clean(report && report.roomCode, 12),
    reason: clean(report && report.reason, 120)
  };
  reports.push(entry);
  if (reports.length > MAX_ENTRIES) reports.splice(0, reports.length - MAX_ENTRIES);
  console.warn(`🚩 Player report: ${entry.reporterName} -> ${entry.targetName} (${entry.reason || 'no reason'}) room ${entry.roomCode}`);
  return entry;
}

function summary() {
  return {
    uptimeSec: Math.floor((Date.now() - startedAt) / 1000),
    recentErrors: errors.length,
    lastErrorAt: errors.length ? errors[errors.length - 1].at : null,
    recentReports: reports.length
  };
}

function listErrors() { return errors.slice().reverse(); }
function listReports() { return reports.slice().reverse(); }

module.exports = { recordError, recordReport, summary, listErrors, listReports };
