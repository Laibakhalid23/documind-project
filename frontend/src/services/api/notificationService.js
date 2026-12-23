import { apiRequest } from "./apiClient";

export async function getNotifications() {
  const response = await apiRequest("/notifications");
  return response.json();
}

export async function markNotificationAsRead(notificationId) {
  const response = await apiRequest(
    `/notifications/${notificationId}/read`,
    { method: "PATCH" }
  );
  return response.json();
}

export async function markAllNotificationsAsRead() {
  const response = await apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
  return response.json();
}

export async function deleteNotification(notificationId) {
  const response = await apiRequest(
    `/notifications/${notificationId}`,
    { method: "DELETE" }
  );
  return response.json();
}