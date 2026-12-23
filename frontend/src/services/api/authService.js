
import {
  apiRequest,
  setAccessToken,
  clearAccessToken,
} from "./apiClient";

import { API_ENDPOINTS } from "./endpoints";

export async function registerUser({ name, email, password }) {
  const response = await apiRequest(API_ENDPOINTS.register, {
    method: "POST",
    body: JSON.stringify({
      name: name.trim(),
      email: email.trim(),
      password,
    }),
  });

  return response.json();
}

export async function loginUser({ email, password }) {
  const response = await apiRequest(API_ENDPOINTS.login, {
    method: "POST",
    body: JSON.stringify({
      email: email.trim(),
      password,
    }),
  });

  const data = await response.json();

  if (!data.access_token) {
    throw new Error("Login response did not contain an access token.");
  }

  setAccessToken(data.access_token);

  return data;
}

export async function getCurrentUser() {
  const response = await apiRequest(API_ENDPOINTS.me);
  return response.json();
}

export async function updateUserProfile({ name }) {
  const response = await apiRequest("/auth/profile", {
    method: "PUT",
    body: JSON.stringify({ name: name.trim() }),
  });

  return response.json();
}

export async function changeUserPassword({
  current_password,
  new_password,
}) {
  const response = await apiRequest("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify({
      current_password,
      new_password,
    }),
  });

  return response.json();
}

export function logoutUser() {
  clearAccessToken();
}
