function parseJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }

  const rawBody = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : req.body;
  if (typeof rawBody !== "string") return null;

  try {
    return JSON.parse(rawBody);
  } catch (error) {
    return null;
  }
}

module.exports = { parseJsonBody };
