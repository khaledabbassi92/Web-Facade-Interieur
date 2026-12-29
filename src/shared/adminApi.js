let inMemoryAdminToken = null;
let inMemoryAdminUser = null;
let inMemorySessionActive = false;

export async function parseJsonResponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {
      success: response.ok,
      message: text || response.statusText,
    };
  }
}

export function setAdminSession(token, user, active = true) {
  inMemoryAdminToken = typeof token === "string" && token.trim() ? token.trim() : null;
  inMemoryAdminUser = typeof user === "string" && user.trim() ? user.trim() : null;
  inMemorySessionActive = Boolean(active || inMemoryAdminToken);
  // Clean up any legacy token previously stored in localStorage.
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
    } catch {
      // Ignore storage errors
    }
  }
}

export function hasAdminSession() {
  return Boolean(inMemoryAdminToken || inMemorySessionActive);
}

export function getAdminToken() {
  return inMemoryAdminToken;
}

export function getAdminUser() {
  return inMemoryAdminUser;
}

export function getAdminHeaders() {
  const headers = {
    "X-Requested-With": "XMLHttpRequest",
  };
  const token = getAdminToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function clearAdminSession() {
  inMemoryAdminToken = null;
  inMemoryAdminUser = null;
  inMemorySessionActive = false;
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
    } catch {
      // Ignore storage errors
    }
  }
}
