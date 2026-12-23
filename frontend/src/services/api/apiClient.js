
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const AUTH_TOKEN_KEY = "documind_access_token";

if (!API_BASE_URL) {
  throw new Error("VITE_API_BASE_URL is not configured.");
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getAccessToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAccessToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY);
}

export async function apiRequest(endpoint, options = {}) {
  let response;

  const headers = new Headers(options.headers || {});
  const token = getAccessToken();

  // Attach the JWT to protected API requests.
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Set JSON content type when sending a JSON body.
  // Do not set it for FormData; the browser handles its boundary.
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      "Unable to connect to the server. Please check your connection and try again.",
      0
    );
  }

  if (response.status === 401) {
    clearAccessToken();

    window.dispatchEvent(new CustomEvent("documind:unauthorized"));
  }

  if (!response.ok) {
    const contentType = response.headers.get("content-type") || "";
    let details = null;

    try {
      if (contentType.includes("application/json")) {
        details = await response.json();
      } else {
        details = await response.text();
      }
    } catch {
      details = null;
    }

    let message = "Something went wrong. Please try again.";

    if (typeof details === "string" && details.trim()) {
      message = details;
    } else if (typeof details?.detail === "string") {
      message = details.detail;
    } else if (Array.isArray(details?.detail)) {
      message = details.detail
        .map((item) => item.msg || "Invalid input")
        .join(", ");
    }

    throw new ApiError(message, response.status, details);
  }

  return response;
}
