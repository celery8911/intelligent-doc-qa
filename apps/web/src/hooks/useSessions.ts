"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export function useSessions(
	sessionId: string | null,
	setSessionId: (id: string | null) => void,
	onSessionCreated?: () => void,
) {
	const { data: sessionList, refetch: refetchSessions } = useQuery(
		trpc.sessions.list.queryOptions(),
	);

	const createSessionMutation = useMutation(
		trpc.sessions.create.mutationOptions({
			onSuccess: (session) => {
				setSessionId(session.sessionId);
				onSessionCreated?.();
				refetchSessions();
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const deleteSessionMutation = useMutation(
		trpc.sessions.delete.mutationOptions({
			onSuccess: (_, vars) => {
				if (sessionId === vars.sessionId) setSessionId(null);
				refetchSessions();
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	return {
		sessionList,
		refetchSessions,
		createSession: () => createSessionMutation.mutate(),
		deleteSession: (id: string) =>
			deleteSessionMutation.mutate({ sessionId: id }),
		isCreating: createSessionMutation.isPending,
		isDeleting: deleteSessionMutation.isPending,
	};
}
