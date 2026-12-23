
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { uploadDocument } from "../services/documentService";
import { DOCUMENTS_QUERY_KEY } from "./useDocuments";

function useDocumentUpload() {
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: uploadDocument,

    onSuccess: () => {
      // Refresh documents list
      queryClient.invalidateQueries({
        queryKey: DOCUMENTS_QUERY_KEY,
      });

      // Refresh notifications immediately
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });
    },
  });

  return {
    uploadDocument: uploadMutation.mutate,
    isUploading: uploadMutation.isPending,
    isSuccess: uploadMutation.isSuccess,
    isError: uploadMutation.isError,
    error: uploadMutation.error,
    data: uploadMutation.data,
    reset: uploadMutation.reset,
  };
}

export default useDocumentUpload;
