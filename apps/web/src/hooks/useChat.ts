"use client";

import { useChat as useAiChat } from "@ai-sdk/react";
import { env } from "@intelligent-doc-qa/env/web";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

interface UseChatOptions {
	sessionId: string | null;
	setSessionId: (id: string) => void;
	refetchSessions: () => void;
	documentIds?: string[];
}

export function useChat({
	sessionId,
	setSessionId,
	refetchSessions,
	documentIds,
}: UseChatOptions) {
	const [question, setQuestion] = useState("");
	const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
	const [lastStreamedText, setLastStreamedText] = useState<string | null>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	const { data: history, refetch: refetchHistory } = useQuery({
		...trpc.sessions.getHistory.queryOptions({ sessionId: sessionId ?? "" }),
		enabled: !!sessionId,
	});

	const createSessionMutation = useMutation(
		trpc.sessions.create.mutationOptions(),
	);

	const transport = useMemo(
		() =>
			new DefaultChatTransport({
				api: `${env.NEXT_PUBLIC_SERVER_URL}/api/chat`,
			}),
		[],
	);

	// Memoize refetchHistory to prevent onFinish from being recreated on every render
	// refetchHistory from useQuery is stable, so empty dependency array is safe
	const stableRefetchHistory = useCallback(() => {
		refetchHistory();
	}, [refetchHistory]);

	// Memoize refetchSessions to prevent onFinish from being recreated on every render
	// refetchSessions is passed as a prop and should be stable from the parent
	const stableRefetchSessions = useCallback(() => {
		refetchSessions();
	}, [refetchSessions]);

	const onFinish = useCallback(() => {
		stableRefetchHistory();
		stableRefetchSessions();
		setPendingQuestion(null);
		setLastStreamedText(null);
	}, [stableRefetchHistory, stableRefetchSessions]);

	// onError uses only stable functions: toast.error (singleton), setPendingQuestion and setLastStreamedText (stable setState)
	// Empty dependency array is correct
	const onError = useCallback((err: Error) => {
		toast.error(err.message);
		setPendingQuestion(null);
		setLastStreamedText(null);
	}, []);

	const {
		sendMessage,
		status,
		messages: streamMessages,
	} = useAiChat({
		transport,
		onFinish,
		onError,
	});

	const isPending =
		status === "submitted" ||
		status === "streaming" ||
		createSessionMutation.isPending;

	const streamingMessage =
		status === "submitted" || status === "streaming"
			? streamMessages.filter((m) => m.role === "assistant").at(-1)
			: undefined;

	const streamingText = useMemo(() => {
		if (!streamingMessage) return null;
		return (
			streamingMessage.parts
				.filter((p) => p.type === "text")
				.map((p) => ("text" in p ? p.text : ""))
				.join("") || null
		);
	}, [streamingMessage]);

	useEffect(() => {
		if (status === "streaming" && streamingText) {
			setLastStreamedText(streamingText);
		}
	}, [status, streamingText]);

	const prevHistoryLengthRef = useRef<number>(0);
	useEffect(() => {
		const len = history?.length ?? 0;
		if (len > prevHistoryLengthRef.current) {
			prevHistoryLengthRef.current = len;
			setLastStreamedText(null);
		}
	}, [history]);

	const _scrollTrigger = (history?.length ?? 0) + streamMessages.length;
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const submit = async () => {
		const q = question.trim();
		if (!q || isPending) return;

		setPendingQuestion(q);
		setQuestion("");

		let activeSessionId = sessionId;

		if (!activeSessionId) {
			try {
				const session = await createSessionMutation.mutateAsync();
				activeSessionId = session.sessionId;
				setSessionId(activeSessionId);
				refetchSessions();
			} catch (err: unknown) {
				const message =
					err instanceof Error ? err.message : "Failed to create session";
				toast.error(message);
				setPendingQuestion(null);
				setQuestion(q);
				return;
			}
		}

		sendMessage(
			{ text: q },
			{
				body: {
					sessionId: activeSessionId,
					documentIds: documentIds?.length ? documentIds : undefined,
				},
			},
		);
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
		isPending,
		status,
		streamingMessage,
		lastStreamedText,
		messagesEndRef,
		submit,
		handleKeyDown,
	};
}
