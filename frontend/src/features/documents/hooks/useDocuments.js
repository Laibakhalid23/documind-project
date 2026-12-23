import { useQuery } from "@tanstack/react-query";
import { getDocuments } from "../services/documentService";
import { useAuth } from "../../auth/context/AuthContext";

export const DOCUMENTS_QUERY_KEY = ["documents"];

export function getDocumentsQueryKey(userId, search = "") {
  return [...DOCUMENTS_QUERY_KEY, userId, search];
}

function useDocuments(search = "") {
  const { user } = useAuth();
  const normalizedSearch = search.trim();
  const userId = user?.user_id;

  const documentsQuery = useQuery({
    queryKey: getDocumentsQueryKey(userId, normalizedSearch),
    queryFn: () => getDocuments(normalizedSearch),
    enabled: Boolean(userId),
  });

  return {
    documents: documentsQuery.data?.documents ?? [],
    totalDocuments: documentsQuery.data?.total_documents ?? 0,
    isLoading: documentsQuery.isLoading,
    isError: documentsQuery.isError,
    error: documentsQuery.error,
    refetch: documentsQuery.refetch,
  };
}

export default useDocuments;