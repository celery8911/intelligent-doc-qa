"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

interface UseChatOptions {
  sessionId: string | null;
  setSessionId: (id: string) => void;
  refetchSessions: () => void;
  documentIds?: string[];
}

export function useChat({ sessionId, setSessionId, refetchSessions, documentIds }: UseChatOptions) {
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: history, refetch: refetchHistory } = useQuery({
    ...trpc.sessions.getHistory.queryOptions({ sessionId: sessionId ?? "" }),
    enabled: !!sessionId,
  });

  const createSessionMutation = useMutation(trpc.sessions.create.mutationOptions());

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

  const submit = async () => {
    const q = question.trim();
    if (!q || askMutation.isPending) return;

    setPendingQuestion(q);
    setQuestion("");

    let activeSessionId = sessionId;

    // Auto-create session if none selected
    if (!activeSessionId) {
      try {
        const session = await createSessionMutation.mutateAsync();
        activeSessionId = session.sessionId;
        setSessionId(activeSessionId);
        refetchSessions();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to create session";
        toast.error(message);
        setPendingQuestion(null);
        setQuestion(q);
        return;
      }
    }

    askMutation.mutate({ question: q, sessionId: activeSessionId, documentIds: documentIds?.length ? documentIds : undefined });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  const isPending = askMutation.isPending || createSessionMutation.isPending;

  return {
    question,
    setQuestion,
    pendingQuestion,
    history,
    isPending,
    messagesEndRef,
    submit,
    handleKeyDown,
  };
}
