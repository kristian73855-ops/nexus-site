const memoryStore = globalThis.__NEXUS_SYNC_STORE__ || (globalThis.__NEXUS_SYNC_STORE__ = {});

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    const key = String(req.query.key || "nexus_global_state_v1");
    return res.status(200).json(memoryStore[key] || null);
  }

  if (req.method === "POST") {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const key = String(body.key || "nexus_global_state_v1");

    const current = memoryStore[key];
    const incomingUpdatedAt = Number(body.updatedAt || Date.now());
    const currentUpdatedAt = Number(current?.updatedAt || 0);

    if (currentUpdatedAt && incomingUpdatedAt < currentUpdatedAt) {
      return res.status(200).json({ ok: true, skipped: true, updatedAt: currentUpdatedAt });
    }

    memoryStore[key] = {
      ...body,
      key,
      updatedAt: incomingUpdatedAt
    };

    return res.status(200).json({ ok: true, updatedAt: incomingUpdatedAt });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
