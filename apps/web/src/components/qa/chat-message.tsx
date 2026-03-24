"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import type { DocPickerMessage } from "@/hooks/useChat";
import { DocPickerBubble } from "./doc-picker-bubble";

interface Turn {
	turnId: string;
	question: string;
	answer: string;
	sources: string[];
}

interface ChatMessageProps {
	turn: Turn;
}

interface DocPickerMessageProps {
	message: DocPickerMessage;
	onComplete: (answer: string, sources: string[]) => void;
}

export function ChatMessage({ turn }: ChatMessageProps) {
	const [copied, setCopied] = useState(false);
	const [helpful, setHelpful] = useState(false);

	const handleCopy = async () => {
		await navigator.clipboard.writeText(turn.answer);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-col items-end gap-2">
				<div className="max-w-[85%] rounded-xl rounded-br-none bg-gradient-to-br from-[#2b3896] to-[#4551af] px-6 py-4 text-white shadow-md">
					<p className="font-medium leading-relaxed">{turn.question}</p>
				</div>
			</div>
			<div className="flex max-w-[90%] gap-4">
				<div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100">
					<span
						className="material-symbols-outlined text-[#2b3896] text-sm"
						style={{ fontVariationSettings: "'FILL' 1" }}
					>
						smart_toy
					</span>
				</div>
				<div className="flex-1 rounded-xl rounded-bl-sm border border-slate-100 bg-white px-6 py-4 text-slate-800 shadow-sm">
					<ReactMarkdown
						components={{
							p: ({ children }) => (
								<p className="mb-2 leading-relaxed last:mb-0">{children}</p>
							),
							ul: ({ children }) => (
								<ul className="mb-2 list-disc space-y-1 pl-5">{children}</ul>
							),
							ol: ({ children }) => (
								<ol className="mb-2 list-decimal space-y-1 pl-5">{children}</ol>
							),
							li: ({ children }) => (
								<li className="leading-relaxed">{children}</li>
							),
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
						{turn.answer}
					</ReactMarkdown>
					{turn.sources && turn.sources.length > 0 && (
						<div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
							{turn.sources.map((src, i) => (
								<div
									key={i}
									className="rounded-lg border-[#2b3896] border-l-4 bg-slate-50 p-2"
								>
									<p className="mb-0.5 font-bold text-[10px] text-slate-400 uppercase">
										相关来源
									</p>
									<p className="truncate font-semibold text-[#2b3896] text-xs">
										{src}
									</p>
								</div>
							))}
						</div>
					)}
					<div className="flex gap-2">
						<button
							onClick={() => setHelpful(true)}
							type="button"
							className={`flex items-center gap-1 rounded-full px-3 py-1.5 font-bold text-xs transition-all ${
								helpful
									? "bg-[#2b3896] text-white"
									: "bg-slate-100 text-[#2b3896] hover:bg-[#2b3896] hover:text-white"
							}`}
						>
							<span
								className="material-symbols-outlined text-xs"
								style={{
									fontVariationSettings: helpful ? "'FILL' 1" : "'FILL' 0",
								}}
							>
								thumb_up
							</span>
							{helpful ? "Thanks!" : "Helpful"}
						</button>
						<button
							onClick={handleCopy}
							type="button"
							className={`flex items-center gap-1 rounded-full px-3 py-1.5 font-bold text-xs transition-all ${
								copied
									? "bg-emerald-100 text-emerald-700"
									: "bg-slate-100 text-slate-500 hover:bg-slate-200"
							}`}
						>
							<span className="material-symbols-outlined text-xs">
								{copied ? "check" : "content_copy"}
							</span>
							{copied ? "Copied!" : "Copy"}
						</button>
					</div>
				</div>
			</div>
		</div>
	);
}

export function DocPickerChatMessage({
	message,
	onComplete,
}: DocPickerMessageProps) {
	return (
		<div className="space-y-4">
			{/* User question bubble */}
			<div className="flex flex-col items-end gap-2">
				<div className="max-w-[85%] rounded-xl rounded-br-none bg-gradient-to-br from-[#2b3896] to-[#4551af] px-6 py-4 text-white shadow-md">
					<p className="font-medium leading-relaxed">{message.question}</p>
				</div>
			</div>
			{/* Doc picker bubble */}
			<div className="flex max-w-[90%] gap-4">
				<div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100">
					<span
						className="material-symbols-outlined text-[#2b3896] text-sm"
						style={{ fontVariationSettings: "'FILL' 1" }}
					>
						smart_toy
					</span>
				</div>
				<div className="flex-1">
					<DocPickerBubble
						question={message.question}
						documents={message.documents}
						onComplete={onComplete}
					/>
				</div>
			</div>
		</div>
	);
}
