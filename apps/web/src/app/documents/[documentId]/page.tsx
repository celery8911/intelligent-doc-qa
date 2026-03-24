"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { use } from "react";
import { trpc } from "@/utils/trpc";

export default function DocumentViewPage({
	params,
}: {
	params: Promise<{ documentId: string }>;
}) {
	const { documentId } = use(params);
	const router = useRouter();

	const { data, isLoading, error } = useQuery(
		trpc.documents.getContent.queryOptions({ documentId }),
	);

	return (
		<div className="flex h-screen flex-col overflow-hidden bg-white">
			{/* Header */}
			<header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-slate-100/50 border-b bg-white/70 px-8 backdrop-blur-xl">
				<button
					type="button"
					onClick={() => router.back()}
					className="flex items-center gap-1 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100"
				>
					<span className="material-symbols-outlined text-xl">arrow_back</span>
				</button>
				<div className="flex items-center gap-2">
					<span className="font-medium text-slate-400 text-sm">Library /</span>
					<span className="font-medium text-slate-400 text-sm">
						Documents /
					</span>
					<span className="font-bold text-indigo-900 text-sm">
						{isLoading ? "Loading..." : (data?.filename ?? documentId)}
					</span>
				</div>
				{data && (
					<button
						type="button"
						onClick={() =>
							router.push(
								`/qa?documentId=${documentId}&documentName=${encodeURIComponent(data.filename)}`,
							)
						}
						className="ml-auto flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 font-bold text-sm text-white transition-colors hover:bg-indigo-700"
					>
						<span className="material-symbols-outlined text-base">forum</span>
						提问
					</button>
				)}
			</header>

			{/* Content */}
			<main className="flex-1 overflow-y-auto p-8">
				<div className="mx-auto max-w-4xl">
					{isLoading && (
						<div className="space-y-3">
							{[1, 2, 3, 4, 5].map((i) => (
								<div
									key={i}
									className="h-4 animate-pulse rounded bg-slate-100"
									style={{ width: `${60 + (i % 3) * 15}%` }}
								/>
							))}
						</div>
					)}
					{error && (
						<div className="rounded-xl border border-red-100 bg-red-50 p-6 text-red-600">
							<p className="font-semibold">加载失败</p>
							<p className="mt-1 text-sm">{error.message}</p>
						</div>
					)}
					{data && (
						<pre className="whitespace-pre-wrap break-words font-mono text-slate-700 text-sm leading-relaxed">
							{data.content}
						</pre>
					)}
				</div>
			</main>
		</div>
	);
}
