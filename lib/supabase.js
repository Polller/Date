function getSupabaseConfig() {
  const projectUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!projectUrl || !serviceRoleKey) return null;

  let parsedUrl;
  try {
    parsedUrl = new URL(projectUrl);
  } catch (error) {
    return null;
  }

  if (parsedUrl.protocol !== "https:") return null;

  return {
    restUrl: `${projectUrl.replace(/\/+$/, "")}/rest/v1`,
    serviceRoleKey
  };
}

function requestSupabase(config, endpoint, options) {
  const requestOptions = options || {};

  return fetch(`${config.restUrl}/${endpoint}`, {
    ...requestOptions,
    headers: {
      apikey: config.serviceRoleKey,
      Authorization: `Bearer ${config.serviceRoleKey}`,
      "Content-Type": "application/json",
      ...requestOptions.headers
    }
  });
}

module.exports = { getSupabaseConfig, requestSupabase };
