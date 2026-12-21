const { parseJsonBody } = require("../lib/request-body");
const { getSupabaseConfig, requestSupabase } = require("../lib/supabase");

const ALLOWED_DATES = new Set([
  "2026-12-26",
  "2026-12-27",
  "2026-12-28",
  "2026-12-29",
  "2026-12-30",
  "2027-01-01",
  "2027-01-02",
  "2027-01-03",
  "2027-01-04",
  "2027-01-05"
]);

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const body = parseJsonBody(req);
  if (!body || !ALLOWED_DATES.has(body.selectedDate)) {
    return res.status(400).json({ error: "Please choose one of the available dates." });
  }

  const config = getSupabaseConfig();
  if (!config) {
    console.error("Date submissions are unavailable because Supabase is not configured.");
    return res.status(503).json({
      error: "Date saving isn't set up on this site yet. Please let him know which day you picked."
    });
  }

  try {
    const response = await requestSupabase(
      config,
      "date_responses?on_conflict=id",
      {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          id: "date-invitation",
          selected_date: body.selectedDate,
          responded_at: new Date().toISOString()
        })
      }
    );

    if (!response.ok) {
      console.error("Supabase rejected a date submission with status", response.status);
      return res.status(502).json({
        error: "We couldn't save your date just now. Please try again or tell him your choice."
      });
    }

    return res.status(200).json({ saved: true });
  } catch (error) {
    console.error("Unable to reach Supabase while saving a date.", error);
    return res.status(502).json({
      error: "We couldn't send your date. Please try again or tell him your choice."
    });
  }
};
