"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { trpc } from "@/utils/trpc";

export interface DocPickerDocument {
	documentId: string;
	filename: string;
}

interface DocPickerBubbleProps {
	/** Original question that triggered the doc-picker */
	question: string;
	/** Pre-loaded document list (from the doc-picker data frame) */
	documents: DocPickerDocument[];
	/** Called when user selects docs and summary is complete */
	onComplete: (answer: string, sources: string[]) => void;
}

type BubbleState = "picking" | "loading" | "done";

export function DocPickerBubble({
	question,
	documents,
	onComplete,
}: DocPickerBubbleProps) {
	const [state, setState] = useState<BubbleState>("picking");
	const [selected, setSelected] = useState<string[]>([]);
	const [doneLabel, setDoneLabel] = useState<string>("");

	const toggle = (id: string) => {
		if (state !== "picking") return;
		setSelected((prev) =>
			prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
		);
	};

	const handleSelect = async (docId: string) => {
		// Single-select: immediately trigger
		const newSelected = [docId];
		setSelected(newSelected);
		setState("loading");

		const selectedDocs = documents.filter((d) =>
			newSelected.includes(d.documentId),
		);
		setDoneLabel(selectedDocs.map((d) => d.filename).join("、"));

		try {
			const res = await fetch(
				`${process.env.NEXT_PUBLIC_SERVER_URL ?? ""}/api/chat`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						messages: [
							{ role: "user", parts: [{ type: "text", text: question }] },
						],
						sessionId: "doc-picker-temp",
						documentIds: newSelected,
					}),
				},
			);

			// Read streamed text
			const reader = res.body?.getReader();
			const decoder = new TextDecoder();
			let fullText = "";
			if (reader) {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;
					fullText += decoder.decode(value, { stream: true });
				}
			}

			// Extract plain text from SSE stream (lines starting with 0:)
			const answer = fullText
				.split("\n")
				.filter((l) => l.startsWith('0:"'))
				.map((l) => {
					try {
						return JSON.parse(l.slice(2));
					} catch {
						return "";
					}
				})
				.join("");

			setState("done");
			onComplete(
				answer || fullText,
				selectedDocs.map((d) => d.filename),
			);
		} catch {
			setState("picking");
		}
	};

	if (state === "done") {
		return (
			<div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-2 text-indigo-700 text-sm">
				<span className="material-symbols-outlined text-base">
					check_circle
				</span>
				<span>已总结：{doneLabel}</span>
			</div>
		);
	}

	if (state === "loading") {
		return (
			<div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white px-4 py-3 text-slate-500 text-sm shadow-sm">
				<span className="material-symbols-outlined animate-spin text-base text-indigo-500">
					progress_activity
				</span>
				<span>正在总结「{doneLabel}」...</span>
			</div>
		);
	}

	return (
		<div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
			<p className="mb-3 font-semibold text-slate-600 text-sm">
				请选择要总结的文档：
			</p>
			<div className="space-y-1">
				{documents.map((doc) => (
					<button
						key={doc.documentId}
						type="button"
						onClick={() => handleSelect(doc.documentId)}
						className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-indigo-50"
					>
						<span className="material-symbols-outlined text-base text-indigo-500">
							article
						</span>
						<span className="truncate text-slate-700">{doc.filename}</span>
						<span className="material-symbols-outlined ml-auto text-base text-slate-300">
							chevron_right
						</span>
					</button>
				))}
			</div>
		</div>
	);
}
