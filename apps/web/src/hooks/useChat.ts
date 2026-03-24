"use client";

import { useChat as useAiChat } from "@ai-sdk/react";
import { env } from "@intelligent-doc-qa/env/web";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { DocPickerDocument } from "@/components/qa/doc-picker-bubble";
import { trpc } from "@/utils/trpc";

interface UseChatOptions {
	sessionId: string | null;
	setSessionId: (id: string) => void;
	refetchSessions: () => void;
	documentIds?: string[];
	setSelectedDocIds?: (ids: string[]) => void;
}

export interface DocPickerMessage {
	type: "doc-picker";
	question: string;
	documents: DocPickerDocument[];
}

export function useChat({
	sessionId,
	setSessionId,
	refetchSessions,
	documentIds,
	setSelectedDocIds: _setSelectedDocIds,
}: UseChatOptions) {
	const [question, setQuestion] = useState("");
	const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
	const [lastStreamedText, setLastStreamedText] = useState<string | null>(null);
	const [docPickerMessage, setDocPickerMessage] =
		useState<DocPickerMessage | null>(null);
	// Track the question that triggered the current stream so we can attach it to doc-picker
	const pendingQuestionRef = useRef<string>("");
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

	const {
		sendMessage,
		status,
		messages: streamMessages,
	} = useAiChat({
		transport,
		onFinish: () => {
			refetchHistory();
			refetchSessions();
			setPendingQuestion(null);
			setLastStreamedText(null);
		},
		onError: (err) => {
			toast.error(err.message);
			setPendingQuestion(null);
			setLastStreamedText(null);
		},
	});

	const isPending =
		status === "submitted" ||
		status === "streaming" ||
		createSessionMutation.isPending;

	const streamingMessage =
		status === "submitted" || status === "streaming"
			? streamMessages.filter((m) => m.role === "assistant").at(-1)
			: undefined;

	// Detect data-doc-picker part in the latest assistant message
	useEffect(() => {
		if (!streamingMessage) return;
		for (const part of streamingMessage.parts) {
			if (
				part.type === "data-doc-picker" &&
				"documents" in part &&
				Array.isArray((part as { documents: unknown }).documents)
			) {
				const docs = (part as { documents: DocPickerDocument[] }).documents;
				setDocPickerMessage({
					type: "doc-picker",
					question: pendingQuestionRef.current,
					documents: docs,
				});
				setPendingQuestion(null);
				setLastStreamedText(null);
				return;
			}
		}
	}, [streamingMessage]);

	useEffect(() => {
		if (status === "streaming" && streamingMessage) {
			const text = streamingMessage.parts
				.filter((p) => p.type === "text")
				.map((p) => ("text" in p ? p.text : ""))
				.join("");
			if (text) setLastStreamedText(text);
		}
	}, [status, streamingMessage]);

	const prevHistoryLengthRef = useRef<number>(0);
	useEffect(() => {
		const len = history?.length ?? 0;
		if (len > prevHistoryLengthRef.current) {
			prevHistoryLengthRef.current = len;
			setLastStreamedText(null);
		}
	}, [history]);

	const scrollTrigger = (history?.length ?? 0) + streamMessages.length;
	useEffect(() => {
		if (scrollTrigger >= 0)
			messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [scrollTrigger]);

	const submit = async () => {
		const q = question.trim();
		if (!q || isPending) return;

		setPendingQuestion(q);
		pendingQuestionRef.current = q;
		setQuestion("");
		setDocPickerMessage(null);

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

	const handleDocPickerComplete = (_answer: string, _sources: string[]) => {
		setDocPickerMessage(null);
		refetchHistory();
		refetchSessions();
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
		docPickerMessage,
		messagesEndRef,
		submit,
		handleKeyDown,
		handleDocPickerComplete,
	};
}
