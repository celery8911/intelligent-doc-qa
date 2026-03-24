"use client";

import { useChat as useAiChat } from "@ai-sdk/react";
import { env } from "@intelligent-doc-qa/env/web";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { useEffect, useRef, useState } from "react";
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
	setSelectedDocIds,
}: UseChatOptions) {
	const [question, setQuestion] = useState("");
	const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
	const [lastStreamedText, setLastStreamedText] = useState<string | null>(null);
	const [docPickerMessage, setDocPickerMessage] =
		useState<DocPickerMessage | null>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	const { data: history, refetch: refetchHistory } = useQuery({
		...trpc.sessions.getHistory.queryOptions({ sessionId: sessionId ?? "" }),
		enabled: !!sessionId,
	});

	const createSessionMutation = useMutation(
		trpc.sessions.create.mutationOptions(),
	);

	const {
		sendMessage,
		status,
		messages: streamMessages,
	} = useAiChat({
		transport: new DefaultChatTransport({
			api: `${env.NEXT_PUBLIC_SERVER_URL}/api/chat`,
			body: {
				sessionId,
				documentIds: documentIds?.length ? documentIds : undefined,
			},
		}),
		onFinish: () => {
			refetchHistory();
			refetchSessions();
			setPendingQuestion(null);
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

		// Pre-flight: check if server returns a doc-picker frame
		// We do a regular fetch first to peek at the X-Doc-Picker header
		try {
			const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/api/chat`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					messages: [
						{ role: "user", parts: [{ type: "text", text: q }], id: "1" },
					],
					sessionId: activeSessionId,
					documentIds: documentIds?.length ? documentIds : undefined,
				}),
			});

			if (res.headers.get("X-Doc-Picker") === "1") {
				// Parse the doc-picker payload
				const text = await res.text();
				const line = text.split("\n").find((l) => l.startsWith("data: "));
				if (line) {
					try {
						const payload = JSON.parse(line.slice(6));
						if (payload.type === "doc-picker") {
							setPendingQuestion(null);
							setDocPickerMessage({
								type: "doc-picker",
								question: q,
								documents: payload.documents,
							});
							return;
						}
					} catch {
						// fall through to normal send
					}
				}
			}
		} catch {
			// pre-flight failed, fall through to normal sendMessage
		}

		// Normal streaming path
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

	const handleDocPickerComplete = (answer: string, sources: string[]) => {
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
