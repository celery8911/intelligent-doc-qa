"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

function formatBytes(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: string | Date) {
	return new Date(date).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

function getFileExt(filename: string) {
	return filename.split(".").pop()?.toUpperCase() ?? "FILE";
}

function getFileIcon(filename: string) {
	const ext = filename.split(".").pop()?.toLowerCase();
	if (ext === "md") return "markdown";
	return "article";
}

export default function DocumentsPage() {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const queryClient = useQueryClient();
	const router = useRouter();
	const [search, setSearch] = useState("");
	const [filterExt, setFilterExt] = useState<string | null>(null);
	const [showFilter, setShowFilter] = useState(false);

	const { data: documents, isLoading } = useQuery(
		trpc.documents.list.queryOptions(),
	);

	const uploadMutation = useMutation(
		trpc.documents.upload.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
				toast.success("文档上传成功");
				if (fileInputRef.current) fileInputRef.current.value = "";
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const deleteMutation = useMutation(
		trpc.documents.delete.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({ queryKey: [["documents", "list"]] });
				toast.success("文档已删除");
			},
			onError: (err) => toast.error(err.message),
		}),
	);

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const buffer = await file.arrayBuffer();
		const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
		uploadMutation.mutate({ filename: file.name, content: base64 });
	};

	const handleDelete = (documentId: string, filename: string) => {
		if (!window.confirm(`确认删除文档「${filename}」？`)) return;
		deleteMutation.mutate({ documentId });
	};

	const totalDocs = documents?.length ?? 0;
	const totalBytes = documents?.reduce((sum, d) => sum + d.fileSize, 0) ?? 0;
	const allExts = documents
		? [...new Set(documents.map((d) => getFileExt(d.filename)))]
		: [];

	const filtered = (documents ?? []).filter((d) => {
		const matchSearch = d.filename.toLowerCase().includes(search.toLowerCase());
		const matchExt = filterExt ? getFileExt(d.filename) === filterExt : true;
		return matchSearch && matchExt;
	});

	return (
		<>
			<header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-slate-100/50 border-b bg-white/70 px-8 backdrop-blur-xl">
				<div className="flex items-center gap-2">
					<span className="font-medium text-slate-400 text-sm">Library /</span>
					<span className="font-bold text-indigo-900 text-sm">Documents</span>
				</div>
				<div className="relative w-80">
					<span className="material-symbols-outlined absolute top-1/2 left-3 -translate-y-1/2 text-lg text-slate-400">
						search
					</span>
					<input
						className="w-full rounded-xl border-none bg-slate-100/50 py-2 pr-4 pl-10 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
						placeholder="Search your knowledge base..."
						type="text"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</div>
			</header>

			<main className="flex-1 p-8">
				<div className="mx-auto max-w-6xl">
					<div className="mb-10 flex items-end justify-between">
						<div>
							<h2
								className="font-extrabold text-4xl text-indigo-950 tracking-tight"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								Knowledge Repository
							</h2>
							<p className="mt-2 text-lg text-slate-500">
								Manage and index your intelligent data layers.
							</p>
						</div>
						<div className="relative flex gap-3">
							<button
								type="button"
								onClick={() => setShowFilter((v) => !v)}
								className={
									"flex items-center gap-2 rounded-full border bg-white px-6 py-2.5 font-bold text-indigo-900 transition-colors hover:bg-slate-50" +
									(filterExt ? "border-[#2b3896]" : "border-slate-200")
								}
							>
								<span className="material-symbols-outlined text-xl">
									filter_list
								</span>
								{filterExt ?? "Filter"}
							</button>
							{showFilter && (
								<div className="absolute top-12 left-0 z-50 min-w-[130px] rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
									<button
										type="button"
										onClick={() => {
											setFilterExt(null);
											setShowFilter(false);
										}}
										className={
											"w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50" +
											(!filterExt
												? "font-bold text-[#2b3896]"
												: "text-slate-600")
										}
									>
										All types
									</button>
									{allExts.length === 0 && (
										<p className="px-3 py-2 text-slate-400 text-xs">
											No documents yet
										</p>
									)}
									{allExts.map((ext) => (
										<button
											key={ext}
											type="button"
											onClick={() => {
												setFilterExt(ext);
												setShowFilter(false);
											}}
											className={
												"w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50" +
												(filterExt === ext
													? "font-bold text-[#2b3896]"
													: "text-slate-600")
											}
										>
											{ext}
										</button>
									))}
								</div>
							)}
							<input
								ref={fileInputRef}
								type="file"
								accept=".txt,.md,.pdf,.docx"
								className="hidden"
								onChange={handleFileChange}
								disabled={uploadMutation.isPending}
							/>
							<button
								type="button"
								onClick={() => fileInputRef.current?.click()}
								disabled={uploadMutation.isPending}
								className="flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2b3896] to-indigo-600 px-8 py-2.5 font-bold text-white shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
							>
								<span className="material-symbols-outlined text-xl">
									cloud_upload
								</span>
								{uploadMutation.isPending ? "Uploading..." : "Upload Document"}
							</button>
						</div>
					</div>

					<div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-2">
						<div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
							<div className="mb-4 w-fit rounded-lg bg-indigo-50 p-2 text-indigo-600">
								<span className="material-symbols-outlined">description</span>
							</div>
							<p className="font-medium text-slate-500 text-sm">
								Total Documents
							</p>
							<p
								className="mt-1 font-bold text-3xl text-indigo-950"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								{isLoading ? "—" : totalDocs.toLocaleString()}
							</p>
						</div>
						<div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
							<div className="mb-4 w-fit rounded-lg bg-orange-50 p-2 text-orange-600">
								<span className="material-symbols-outlined">storage</span>
							</div>
							<p className="font-medium text-slate-500 text-sm">Storage Used</p>
							<p
								className="mt-1 font-bold text-3xl text-indigo-950"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								{isLoading ? "—" : formatBytes(totalBytes)}
							</p>
						</div>
					</div>

					<div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
						<div className="flex items-center justify-between border-slate-100 border-b bg-slate-50/50 px-6 py-4">
							<h3
								className="font-bold text-indigo-950 text-lg"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								Recent Uploads
							</h3>
							{(search || filterExt) && (
								<span className="text-slate-400 text-xs">
									{filtered.length} of {totalDocs} shown
								</span>
							)}
						</div>
						<div className="overflow-x-auto">
							<table className="w-full border-collapse text-left">
								<thead>
									<tr className="border-slate-100 border-b bg-slate-50/30 text-slate-500">
										<th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">
											Name
										</th>
										<th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">
											Type
										</th>
										<th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">
											Upload Date
										</th>
										<th className="px-6 py-4 font-bold text-xs uppercase tracking-wider">
											Size
										</th>
										<th className="px-6 py-4 text-right font-bold text-xs uppercase tracking-wider">
											Actions
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-50">
									{isLoading ? (
										[1, 2, 3].map((i) => (
											<tr key={i}>
												<td colSpan={5} className="px-6 py-4">
													<div className="h-8 animate-pulse rounded bg-slate-100" />
												</td>
											</tr>
										))
									) : filtered.length === 0 ? (
										<tr>
											<td
												colSpan={5}
												className="px-6 py-16 text-center text-slate-400"
											>
												<span className="material-symbols-outlined mb-2 block text-4xl opacity-30">
													description
												</span>
												<p className="text-sm">
													{search || filterExt
														? "No documents match your filter."
														: "No documents yet. Upload one to get started."}
												</p>
											</td>
										</tr>
									) : (
										filtered.map((doc) => (
											<tr
												key={doc.documentId}
												className="group transition-colors hover:bg-slate-50/50"
											>
												<td className="px-6 py-4">
													<div className="flex items-center gap-3">
														<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-indigo-50 group-hover:text-indigo-600">
															<span className="material-symbols-outlined">
																{getFileIcon(doc.filename)}
															</span>
														</div>
														<div>
															<p className="font-semibold text-indigo-950">
																{doc.filename}
															</p>
															<p className="text-slate-400 text-xs">Document</p>
														</div>
													</div>
												</td>
												<td className="px-6 py-4">
													<span className="rounded-md bg-slate-100 px-2 py-1 font-bold text-[10px] text-slate-600">
														{getFileExt(doc.filename)}
													</span>
												</td>
												<td className="px-6 py-4 text-slate-500 text-sm">
													{formatDate(doc.uploadTime)}
												</td>
												<td className="px-6 py-4 text-slate-500 text-sm">
													{formatBytes(doc.fileSize)}
												</td>
												<td className="px-6 py-4 text-right">
													<div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
														<button
															type="button"
															title="提问"
															onClick={() =>
																router.push(
																	`/qa?documentId=${doc.documentId}&documentName=${encodeURIComponent(doc.filename)}`,
																)
															}
															className="rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50"
														>
															<span className="material-symbols-outlined text-xl">
																forum
															</span>
														</button>
														<button
															type="button"
															title="查看文档"
															onClick={() =>
																router.push(`/documents/${doc.documentId}`)
															}
															className="rounded-lg p-2 text-indigo-600 transition-colors hover:bg-indigo-50"
														>
															<span className="material-symbols-outlined text-xl">
																visibility
															</span>
														</button>
														<button
															type="button"
															title="删除"
															onClick={() =>
																handleDelete(doc.documentId, doc.filename)
															}
															disabled={deleteMutation.isPending}
															className="rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50"
														>
															<span className="material-symbols-outlined text-xl">
																delete
															</span>
														</button>
													</div>
												</td>
											</tr>
										))
									)}
								</tbody>
							</table>
						</div>
						{filtered.length > 0 && (
							<div className="border-slate-100 border-t bg-slate-50/50 px-6 py-4">
								<p className="text-slate-500 text-sm">
									Showing{" "}
									<span className="font-bold text-indigo-950">
										{filtered.length}
									</span>{" "}
									documents
								</p>
							</div>
						)}
					</div>

					<div className="group relative mt-12 flex items-center gap-6 overflow-hidden rounded-3xl border border-indigo-100 bg-indigo-50/50 p-8">
						<div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/40 blur-3xl transition-transform duration-700 group-hover:scale-110" />
						<div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
							<span className="material-symbols-outlined text-3xl text-indigo-600">
								lightbulb
							</span>
						</div>
						<div className="relative z-10">
							<h4
								className="font-bold text-indigo-900 text-lg"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								AI Intelligence Layer Insight
							</h4>
							<p className="mt-1 text-indigo-900/70 leading-relaxed">
								Organize your documents into clusters to improve AI response
								accuracy.{" "}
								<button
									type="button"
									onClick={() =>
										toast.info(
											"Auto-tagging is not yet available in this version.",
										)
									}
									className="font-bold underline transition-colors hover:text-indigo-600"
								>
									Auto-tag now
								</button>
							</p>
						</div>
					</div>
				</div>
			</main>
		</>
	);
}
