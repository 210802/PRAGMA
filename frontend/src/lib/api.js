/**
 * Shared fetch helpers. The auth token is set by AuthContext on sign-in
 * and cleared on sign-out. Module-level storage avoids prop-drilling the
 * token to every component that makes API calls.
 */

let _token = null;

export function setAuthToken(token) {
  _token = token;
}

export function getAuthHeaders() {
  return _token ? { Authorization: `Bearer ${_token}` } : {};
}

export async function apiGet(path) {
  try {
    const res = await fetch(path, { headers: getAuthHeaders() });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiPost(path, body) {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiPatch(path) {
  try {
    const res = await fetch(path, { method: "PATCH", headers: getAuthHeaders() });
    return res.ok;
  } catch {
    return false;
  }
}

export async function apiDelete(path, body) {
  try {
    const res = await fetch(path, {
      method: "DELETE",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.ok;
  } catch {
    return false;
  }
}
