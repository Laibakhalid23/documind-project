
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteDocument } from "../services/documentService";


function useDeleteDocument() {
  const queryClient = useQueryClient();

  const {
    mutate: deleteDocumentMutation,
    isPending: isDeleting,
    isError,
    error,
    isSuccess,
    reset,
  } = useMutation({
    mutationFn: deleteDocument,

    onSuccess: async () => {
      // Refresh the document library after successful deletion.
      await queryClient.invalidateQueries({
        queryKey: ["documents"],
      });
    },
  });

  return {
    deleteDocument: deleteDocumentMutation,
    isDeleting,
    isError,
    error,
    isSuccess,
    reset,
  };
}

export default useDeleteDocument;
