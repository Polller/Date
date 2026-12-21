const { parseJsonBody } = require("../lib/request-body");
const {
  clientHash,
  getAdminConfig,
  passwordMatches,
  setSessionCookie
} = require("../lib/admin-auth");
const { getSupabaseConfig, requestSupabase } = require("../lib/supabase");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const adminConfig = getAdminConfig();
  const supabaseConfig = getSupabaseConfig();
  if (!adminConfig || !supabaseConfig) {
    console.error("Admin login is unavailable because required environment variables are missing or invalid.");
    return res.status(503).json({
      error: "The admin page isn't configured yet. Check the Vercel environment variables."
    });
  }

  const body = parseJsonBody(req);
  if (!body || typeof body.password !== "string" || body.password.length > 256) {
    return res.status(400).json({ error: "Enter the admin password." });
  }

  const validPassword = passwordMatches(body.password, adminConfig.password);
  const ipHash = clientHash(req, adminConfig.sessionSecret);

  try {
    const response = await requestSupabase(
      supabaseConfig,
      "rpc/check_admin_login",
      {
        method: "POST",
        body: JSON.stringify({
          p_client_hash: ipHash,
          p_password_valid: validPassword
        })
      }
    );

    if (!response.ok) {
      console.error("Supabase rejected the admin login rate-limit request with status", response.status);
      return res.status(503).json({ error: "Admin sign-in is temporarily unavailable." });
    }

    const result = await response.json();
    const attempt = Array.isArray(result) ? result[0] : result;
    if (attempt && attempt.allowed && validPassword) {
      setSessionCookie(res, adminConfig.sessionSecret);
      return res.status(200).json({ authenticated: true });
    }

    if (attempt && attempt.locked) {
      return res.status(429).json({
        error: "Too many incorrect attempts. Please wait 15 minutes before trying again."
      });
    }

    return res.status(401).json({ error: "That password didn't match. Please try again." });
  } catch (error) {
    console.error("Unable to reach Supabase during admin sign-in.", error);
    return res.status(503).json({ error: "Admin sign-in is temporarily unavailable." });
  }
};
