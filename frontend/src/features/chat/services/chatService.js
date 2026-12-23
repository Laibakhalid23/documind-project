
import { apiRequest } from "../../../services/api/apiClient";
import { API_ENDPOINTS } from "../../../services/api/endpoints";

export async function askQuestion({ question, documentId }) {
  const response = await apiRequest(API_ENDPOINTS.ask, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question,
      document_id: documentId,
    }),
  });

  return response.json();
}
