const loginView = document.querySelector("#admin-login-view");
const loginForm = document.querySelector("#admin-login-form");
const loginButton = document.querySelector("#admin-login-button");
const loginError = document.querySelector("#admin-login-error");
const dashboard = document.querySelector("#admin-dashboard");
const dashboardError = document.querySelector("#admin-dashboard-error");
const noResponse = document.querySelector("#no-response");
const savedResponse = document.querySelector("#saved-response");
const selectedDate = document.querySelector("#admin-selected-date");
const respondedAt = document.querySelector("#admin-responded-at");
const refreshButton = document.querySelector("#refresh-responses");
const logoutButton = document.querySelector("#admin-logout");

let refreshInProgress = false;
let refreshTimer = null;

function showLogin() {
  loginView.hidden = false;
  dashboard.hidden = true;
  loginError.hidden = true;
  if (refreshTimer) {
    window.clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

function formatSelectedDate(value) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function startRefreshTimer() {
  if (refreshTimer) return;
  refreshTimer = window.setInterval(() => {
    if (!dashboard.hidden) loadResponses();
  }, 15000);
}

async function loadResponses() {
  if (refreshInProgress) return;
  refreshInProgress = true;

  try {
    const response = await fetch("/api/admin-responses", { cache: "no-store" });
    if (response.status === 401) {
      showLogin();
      return;
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Couldn't load the saved date. Please refresh and try again.");
    }

    loginView.hidden = true;
    dashboard.hidden = false;
    dashboardError.hidden = true;

    if (!result.response) {
      noResponse.hidden = false;
      savedResponse.hidden = true;
    } else {
      noResponse.hidden = true;
      savedResponse.hidden = false;
      selectedDate.textContent = formatSelectedDate(result.response.selectedDate);
      const timestamp = new Date(result.response.respondedAt);
      respondedAt.dateTime = result.response.respondedAt;
      respondedAt.textContent = Number.isNaN(timestamp.getTime())
        ? result.response.respondedAt
        : timestamp.toLocaleString();
    }

    startRefreshTimer();
  } catch (error) {
    console.error("Unable to load date responses.", error);
    if (dashboard.hidden) {
      loginError.textContent = error.message;
      loginError.hidden = false;
    } else {
      dashboardError.textContent = error.message;
      dashboardError.hidden = false;
    }
  } finally {
    refreshInProgress = false;
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginButton.disabled = true;
  loginError.hidden = true;

  try {
    const response = await fetch("/api/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: loginForm.elements.password.value })
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Couldn't sign in. Please try again.");
    }

    loginForm.reset();
    await loadResponses();
  } catch (error) {
    console.error("Admin sign-in failed.", error);
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    loginButton.disabled = false;
  }
});

refreshButton.addEventListener("click", () => loadResponses());

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    const response = await fetch("/api/admin-logout", { method: "POST" });
    if (!response.ok) {
      throw new Error("Couldn't sign out. Please close this page and try again.");
    }
    showLogin();
  } catch (error) {
    console.error("Admin sign-out failed.", error);
    dashboardError.textContent = error.message;
    dashboardError.hidden = false;
  } finally {
    logoutButton.disabled = false;
  }
});

loadResponses();
