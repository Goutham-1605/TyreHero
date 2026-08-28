/**
 * Vendored copy of devpulse-client's core logic.
 *
 * Copied directly into TyreHero's repo (rather than installed as an
 * external package) because Render only has access to TyreHero's own
 * git history — a relative `npm install ../devpulse-client` path would
 * work locally but fail in Render's isolated build environment.
 *
 * emit() never throws and never blocks — DevPulse being down must never
 * affect TyreHero itself.
 */
class DevPulseClient {
  constructor({ apiKey, ingestUrl }) {
    this.apiKey = apiKey;
    this.ingestUrl = (ingestUrl || "http://localhost:8000").replace(/\/$/, "");
  }

  emit(event) {
    if (!event || !event.service || !event.eventType || !event.message) {
      console.warn("[devpulse] emit() requires service, eventType, and message — skipping");
      return;
    }

    const payload = {
      service: event.service,
      event_type: event.eventType,
      severity: event.severity || "info",
      message: event.message,
      metadata: event.metadata || {},
    };

    fetch(`${this.ingestUrl}/api/ingest`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": this.apiKey,
      },
      body: JSON.stringify(payload),
    }).catch((err) => {
      console.warn("[devpulse] failed to emit event:", err.message);
    });
  }
}

module.exports = DevPulseClient;