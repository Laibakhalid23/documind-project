
import { apiRequest } from "../../../services/api/apiClient";
import { API_ENDPOINTS } from "../../../services/api/endpoints";


export async function uploadDocument(file) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await apiRequest(API_ENDPOINTS.upload, {
    method: "POST",
    body: formData,
  });

  return response.json();
}


/**
 * Retrieve documents from the backend.
 *
 * @param {string} search - Optional filename search term.
 */
export async function getDocuments(search = "") {
  const query = search.trim()
    ? `?${new URLSearchParams({ search: search.trim() }).toString()}`
    : "";

  const response = await apiRequest(
    `${API_ENDPOINTS.documents}${query}`
  );

  return response.json();
}


export function getDocumentFileUrl(documentId) {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  return `${baseUrl}/documents/${encodeURIComponent(documentId)}/file`;
}


export async function locateEvidence(
  documentId,
  page,
  evidencePassages
) {
  const response = await apiRequest(
    `/documents/${encodeURIComponent(documentId)}/evidence-location`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        page,
        evidence_passages: evidencePassages,
      }),
    }
  );

  return response.json();
}


/**
 * Permanently delete a document and its associated backend data.
 *
 * The backend handles deletion from Qdrant, PDF storage,
 * and SQLite metadata.
 */
export async function deleteDocument(documentId) {
  const response = await apiRequest(
    `/documents/${encodeURIComponent(documentId)}`,
    {
      method: "DELETE",
    }
  );

  return response.json();
}
