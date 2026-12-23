import { apiRequest } from "./apiClient";

export async function checkBackendHealth() {
  const response = await apiRequest("/");

  return response.json();
}