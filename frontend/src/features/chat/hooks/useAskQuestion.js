
import { useMutation } from "@tanstack/react-query";
import { askQuestion } from "../services/chatService";

function useAskQuestion() {
  const mutation = useMutation({
    mutationFn: askQuestion,
  });

  return {
    askQuestion: mutation.mutateAsync,
    isAsking: mutation.isPending,
    reset: mutation.reset,
  };
}

export default useAskQuestion;
