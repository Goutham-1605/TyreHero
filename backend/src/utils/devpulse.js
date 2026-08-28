/**
 * DevPulse instrumentation for TyreHero.
 *
 * Production safety: this only initializes a real client if
 * DEVPULSE_API_KEY is set in the environment. On Render, that variable
 * will simply not exist until you deliberately add it — so emit() calls
 * throughout the codebase are true no-ops in production by default,
 * not just "quietly failing network calls."
 *
 * Usage elsewhere in TyreHero:
 *   const devpulse = require("./utils/devpulse");
 *   devpulse.emit({ service: "auth", eventType: "login_failed", message: "..." });
 */
const DevPulseClient = require("./devpulseClientSDK");

let client = null;

if (process.env.DEVPULSE_API_KEY) {
  client = new DevPulseClient({
    apiKey: process.env.DEVPULSE_API_KEY,
    ingestUrl: process.env.DEVPULSE_INGEST_URL || "http://localhost:8000",
  });
  console.log("[devpulse] instrumentation enabled");
} else {
  console.log("[devpulse] DEVPULSE_API_KEY not set — instrumentation disabled (no-op)");
}

module.exports = {
  emit(event) {
    if (!client) return; // no-op — nothing happens, not even a network call
    client.emit(event);
  },
};