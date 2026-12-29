let inMemoryAdminToken = null;
let inMemoryAdminUser = null;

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

export function setAdminSession(token, user) {
  inMemoryAdminToken = typeof token === "string" && token.trim() ? token.trim() : null;
  inMemoryAdminUser = typeof user === "string" && user.trim() ? user.trim() : null;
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

export function getAdminToken() {
  return inMemoryAdminToken;
}

export function getAdminUser() {
  return inMemoryAdminUser;
}

export function getAdminHeaders() {
  const token = getAdminToken();
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`,
  };
}

export function clearAdminSession() {
  inMemoryAdminToken = null;
  inMemoryAdminUser = null;
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem("admin_token");
      localStorage.removeItem("admin_user");
    } catch {
      // Ignore storage errors
    }
  }
}
