"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export function useChat(sessionId: string | null, refetchSessions: () => void) {
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: history, refetch: refetchHistory } = useQuery({
    ...trpc.sessions.getHistory.queryOptions({ sessionId: sessionId ?? "" }),
    enabled: !!sessionId,
  });

  const askMutation = useMutation(
    trpc.qa.ask.mutationOptions({
      onSuccess: () => {
        refetchHistory();
        refetchSessions();
        setPendingQuestion(null);
      },
      onError: (err) => {
        toast.error(err.message);
        setPendingQuestion(null);
      },
    }),
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, pendingQuestion]);

  const submit = () => {
    if (!question.trim() || !sessionId || askMutation.isPending) return;
    const q = question.trim();
    setPendingQuestion(q);
    setQuestion("");
    askMutation.mutate({ question: q, sessionId });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return {
    question,
    setQuestion,
    pendingQuestion,
    history,
    isPending: askMutation.isPending,
    messagesEndRef,
    submit,
    handleKeyDown,
  };
}
