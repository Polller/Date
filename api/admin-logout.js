const { clearSessionCookie, isAuthenticated } = require("../lib/admin-auth");

module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (isAuthenticated(req)) {
    clearSessionCookie(res);
  }

  return res.status(200).json({ loggedOut: true });
};
