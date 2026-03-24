"use client";

import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@intelligent-doc-qa/ui/components/dropdown-menu";
import { PageHeader } from "@intelligent-doc-qa/ui/components/page-header";
import { useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import {
	ChatMessage,
	DocPickerChatMessage,
} from "@/components/qa/chat-message";
import { SessionList } from "@/components/qa/session-list";
import { useChat } from "@/hooks/useChat";
import { useUploadDocument } from "@/hooks/useDocuments";
import { useSessions } from "@/hooks/useSessions";
import { trpc } from "@/utils/trpc";

const SUGGESTIONS = [
	"Risk factors",
	"Competitor analysis",
	"Financial highlights",
];

export default function QAPage() {
	const [sessionId, setSessionId] = useState<string | null>(null);
	const [sessionSearch, setSessionSearch] = useState("");
	const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
	const router = useRouter();
	const searchParams = useSearchParams();

	// Task 8.1–8.3: read URL params and pre-select document
	const urlDocumentId = searchParams.get("documentId");
	const urlDocumentName = searchParams.get("documentName");

	useEffect(() => {
		if (urlDocumentId) {
			setSelectedDocIds([urlDocumentId]);
		}
	}, [urlDocumentId]);

	const { data: allDocs } = useQuery(trpc.documents.list.queryOptions());

	const {
		sessionList,
		refetchSessions,
		createSession,
		deleteSession,
		isCreating,
	} = useSessions(sessionId, setSessionId);

	const {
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
	} = useChat({
		sessionId,
		setSessionId,
		refetchSessions,
		documentIds: selectedDocIds,
		setSelectedDocIds,
	});

	const {
		fileInputRef,
		handleFileChange,
		isPending: isUploading,
	} = useUploadDocument((documentId) => {
		toast.success("Document uploaded to knowledge base");
		setSelectedDocIds((prev) => [...prev, documentId]);
	});

	const filteredSessions = sessionSearch
		? sessionList?.filter((s) =>
				(s.title ?? "New Session")
					.toLowerCase()
					.includes(sessionSearch.toLowerCase()),
			)
		: sessionList;

	const toggleDoc = (id: string) => {
		setSelectedDocIds((prev) =>
			prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
		);
	};

	const selectedLabel =
		selectedDocIds.length === 0
			? "All documents"
			: selectedDocIds.length === 1
				? (allDocs?.find((d) => d.documentId === selectedDocIds[0])?.filename ??
					"1 document")
				: `${selectedDocIds.length} documents`;

	return (
		<div className="flex h-screen overflow-hidden">
			<SessionList
				sessions={filteredSessions}
				activeSessionId={sessionId}
				onSelect={setSessionId}
				onDelete={deleteSession}
				onNew={createSession}
				isCreating={isCreating}
				search={sessionSearch}
				onSearchChange={setSessionSearch}
			/>

			<div className="flex flex-1 flex-col overflow-hidden">
				<PageHeader
					title="Agent Q&A"
					actions={
						<button
							type="button"
							onClick={() => router.push("/documents")}
							className="flex items-center gap-2 rounded-full bg-slate-100/50 px-3 py-1.5 transition-colors hover:bg-slate-200/50"
						>
							<span className="material-symbols-outlined text-[#2b3896] text-sm">
								article
							</span>
							<span className="font-semibold text-slate-500 text-xs">
								Knowledge Base
							</span>
							<span className="material-symbols-outlined text-slate-400 text-xs">
								open_in_new
							</span>
						</button>
					}
				/>

				{/* Chat area */}
				<div className="flex-1 space-y-8 overflow-y-auto scroll-smooth p-6 md:p-10">
					{!sessionId && !docPickerMessage ? (
						<EmptyState text="Create a new session or select one from the left to start asking questions." />
					) : (
						<div className="mx-auto max-w-3xl space-y-8">
							{sessionId &&
								(!history || history.length === 0) &&
								!isPending &&
								!docPickerMessage && (
									<EmptyState text="Ask questions about your uploaded documents to get intelligent answers." />
								)}
							{history?.map((turn) => (
								<ChatMessage key={turn.turnId} turn={turn} />
							))}
							{/* Doc-picker bubble (summarize with no docs selected) */}
							{docPickerMessage && (
								<DocPickerChatMessage
									message={docPickerMessage}
									onComplete={handleDocPickerComplete}
								/>
							)}
							{/* Pending question bubble */}
							{isPending && pendingQuestion && (
								<div className="flex flex-col items-end gap-2">
									<div className="max-w-[85%] rounded-xl rounded-br-none bg-gradient-to-br from-[#2b3896] to-[#4551af] px-6 py-4 text-white shadow-md">
										<p className="font-medium leading-relaxed">
											{pendingQuestion}
										</p>
									</div>
								</div>
							)}
							{/* Thinking indicator while waiting for first token */}
							{status === "submitted" && <ThinkingIndicator />}
							{/* Streaming bubble — stays visible until history refreshes (avoids flicker) */}
							{(status === "streaming" || lastStreamedText) &&
								!docPickerMessage && (
									<div className="flex items-start gap-4">
										<div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50">
											<span
												className="material-symbols-outlined text-[#2b3896] text-sm"
												style={{ fontVariationSettings: "'FILL' 1" }}
											>
												bolt
											</span>
										</div>
										<div className="max-w-[85%] rounded-xl rounded-tl-none border border-slate-100 bg-white px-6 py-4 shadow-sm">
											<MarkdownContent>
												{status === "streaming" && streamingMessage
													? streamingMessage.parts
															.filter((p) => p.type === "text")
															.map((p) => ("text" in p ? p.text : ""))
															.join("") ||
														(lastStreamedText ?? "")
													: (lastStreamedText ?? "")}
											</MarkdownContent>
										</div>
									</div>
								)}
							<div ref={messagesEndRef} />
						</div>
					)}
				</div>

				{/* Input */}
				<div className="shrink-0 bg-gradient-to-t from-[#f8f9fa] via-[#f8f9fa] to-transparent p-6">
					<div className="group relative mx-auto max-w-4xl">
						<div className="mb-3 flex items-center gap-2 overflow-x-auto">
							{/* Document scope picker — DropdownMenu auto-flips when space below is insufficient */}
							<DropdownMenu>
								<DropdownMenuTrigger
									className={
										"flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-bold text-xs transition-colors" +
										(selectedDocIds.length > 0
											? "border-[#2b3896] bg-indigo-50 text-[#2b3896]"
											: "border-slate-200 bg-white text-slate-500 hover:border-slate-300")
									}
								>
									<span className="material-symbols-outlined text-sm">
										folder_open
									</span>
									<span className="max-w-[160px] truncate">
										{selectedLabel}
									</span>
									<span className="material-symbols-outlined text-xs">
										expand_more
									</span>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									side="top"
									align="start"
									sideOffset={6}
									className="max-h-64 min-w-[220px] overflow-y-auto rounded-xl p-2"
								>
									<p className="px-3 py-1.5 font-bold text-[10px] text-slate-400 uppercase tracking-wider">
										Search scope
									</p>
									<DropdownMenuItem
										onClick={() => setSelectedDocIds([])}
										className={
											"flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm" +
											(selectedDocIds.length === 0
												? "font-bold text-[#2b3896]"
												: "text-slate-600")
										}
									>
										<span className="material-symbols-outlined text-base">
											public
										</span>
										All documents
									</DropdownMenuItem>
									{(!allDocs || allDocs.length === 0) && (
										<p className="px-3 py-2 text-slate-400 text-xs">
											No documents yet
										</p>
									)}
									<DropdownMenuSeparator />
									{allDocs?.map((doc) => {
										const selected = selectedDocIds.includes(doc.documentId);
										return (
											<DropdownMenuCheckboxItem
												key={doc.documentId}
												checked={selected}
												onCheckedChange={() => toggleDoc(doc.documentId)}
												className={
													"flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm" +
													(selected
														? "font-bold text-[#2b3896]"
														: "text-slate-600")
												}
											>
												<span className="truncate">{doc.filename}</span>
											</DropdownMenuCheckboxItem>
										);
									})}
								</DropdownMenuContent>
							</DropdownMenu>

							{/* Suggestion chips */}
							{SUGGESTIONS.map((s) => (
								<button
									key={s}
									type="button"
									onClick={() => setQuestion(s)}
									className="shrink-0 rounded-full border border-slate-100 bg-white px-4 py-1.5 font-bold text-slate-500 text-xs transition-colors hover:border-[#2b3896] hover:text-[#2b3896]"
								>
									{s}
								</button>
							))}
						</div>

						<div className="relative flex items-center gap-2 rounded-xl border border-slate-100/50 bg-white p-2 shadow-2xl transition-all group-focus-within:ring-4 group-focus-within:ring-indigo-100">
							<input
								ref={fileInputRef}
								type="file"
								accept=".txt,.md,.pdf,.docx"
								className="hidden"
								onChange={handleFileChange}
								disabled={isUploading}
							/>
							<button
								type="button"
								onClick={() => fileInputRef.current?.click()}
								disabled={isUploading}
								title="Upload document to knowledge base"
								className="shrink-0 p-3 text-slate-400 transition-colors hover:text-[#2b3896] disabled:cursor-not-allowed disabled:opacity-40"
							>
								<span className="material-symbols-outlined">
									{isUploading ? "hourglass_empty" : "attach_file"}
								</span>
							</button>
							<textarea
								value={question}
								onChange={(e) => setQuestion(e.target.value)}
								onKeyDown={handleKeyDown}
								disabled={isPending}
								className="flex-1 resize-none self-center border-none bg-transparent px-2 py-3 font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0"
								placeholder={
									urlDocumentId &&
									selectedDocIds.length === 1 &&
									urlDocumentName
										? `正在针对「${urlDocumentName}」提问`
										: "Ask your intelligent assistant anything..."
								}
								rows={1}
							/>
							<button
								type="button"
								onClick={submit}
								disabled={!question.trim() || isPending}
								className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white shadow-lg transition-all hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
							>
								<span
									className="material-symbols-outlined"
									style={{ fontVariationSettings: "'FILL' 1" }}
								>
									send
								</span>
							</button>
						</div>
						<p className="mt-3 text-center font-medium text-[10px] text-slate-400 uppercase tracking-widest">
							The Intelligent Layer may produce inaccurate information about
							people, places, or facts.
						</p>
					</div>
				</div>
			</div>
		</div>
	);
}

function MarkdownContent({ children }: { children: string }) {
	return (
		<ReactMarkdown
			components={{
				p: ({ children }) => (
					<p className="mb-2 text-slate-800 leading-relaxed last:mb-0">
						{children}
					</p>
				),
				ul: ({ children }) => (
					<ul className="mb-2 list-disc space-y-1 pl-5 text-slate-800">
						{children}
					</ul>
				),
				ol: ({ children }) => (
					<ol className="mb-2 list-decimal space-y-1 pl-5 text-slate-800">
						{children}
					</ol>
				),
				li: ({ children }) => <li className="leading-relaxed">{children}</li>,
				strong: ({ children }) => (
					<strong className="font-semibold">{children}</strong>
				),
				code: ({ children }) => (
					<code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-700 text-sm">
						{children}
					</code>
				),
				pre: ({ children }) => (
					<pre className="mb-2 overflow-x-auto rounded-lg bg-slate-100 p-3 font-mono text-sm">
						{children}
					</pre>
				),
				h1: ({ children }) => (
					<h1 className="mb-2 font-bold text-lg">{children}</h1>
				),
				h2: ({ children }) => (
					<h2 className="mb-2 font-bold text-base">{children}</h2>
				),
				h3: ({ children }) => (
					<h3 className="mb-1 font-bold text-sm">{children}</h3>
				),
			}}
		>
			{children}
		</ReactMarkdown>
	);
}

function EmptyState({ text }: { text: string }) {
	return (
		<div className="mx-auto mt-20 max-w-3xl text-center">
			<div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2 font-bold text-amber-700 text-xs">
				<span className="material-symbols-outlined text-sm">auto_awesome</span>
				Insight Mode Active
			</div>
			<h3
				className="mb-2 font-bold text-3xl text-slate-800 tracking-tight"
				style={{ fontFamily: "Manrope, sans-serif" }}
			>
				How can I help you today?
			</h3>
			<p className="font-medium text-slate-500">{text}</p>
		</div>
	);
}

function ThinkingIndicator() {
	return (
		<div className="flex items-center gap-4">
			<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50">
				<span
					className="material-symbols-outlined animate-pulse text-[#2b3896] text-sm"
					style={{ fontVariationSettings: "'FILL' 1" }}
				>
					bolt
				</span>
			</div>
			<div className="flex items-center gap-1">
				<div className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2b3896] [animation-delay:-0.3s]" />
				<div className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2b3896] [animation-delay:-0.15s]" />
				<div className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2b3896]" />
			</div>
			<p className="font-bold text-slate-400 text-xs uppercase tracking-widest">
				Assistant is thinking...
			</p>
		</div>
	);
}
