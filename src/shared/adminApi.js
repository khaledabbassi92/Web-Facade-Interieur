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

export function getAdminToken() {
  return typeof window !== "undefined" ? localStorage.getItem("admin_token") : null;
}

export function getAdminHeaders() {
  const token = getAdminToken();
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`,
  };
}

export function clearAdminSession() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
  }
}
