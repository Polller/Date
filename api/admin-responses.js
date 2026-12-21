const { isAuthenticated } = require("../lib/admin-auth");
const { getSupabaseConfig, requestSupabase } = require("../lib/supabase");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: "Please sign in to view date responses." });
  }

  const config = getSupabaseConfig();
  if (!config) {
    console.error("Admin responses are unavailable because Supabase is not configured.");
    return res.status(503).json({ error: "The response database isn't configured yet." });
  }

  try {
    const response = await requestSupabase(
      config,
      "date_responses?select=selected_date,responded_at&id=eq.date-invitation&limit=1",
      { method: "GET" }
    );

    if (!response.ok) {
      console.error("Supabase rejected an admin response request with status", response.status);
      return res.status(502).json({ error: "Couldn't load the saved date. Please refresh and try again." });
    }

    const rows = await response.json();
    const row = rows[0];
    return res.status(200).json({
      response: row
        ? { selectedDate: row.selected_date, respondedAt: row.responded_at }
        : null
    });
  } catch (error) {
    console.error("Unable to reach Supabase while loading admin responses.", error);
    return res.status(502).json({ error: "Couldn't load the saved date. Please refresh and try again." });
  }
};
