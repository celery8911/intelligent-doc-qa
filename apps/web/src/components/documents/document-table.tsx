"use client";

import {
	formatBytes,
	formatDate,
	getFileExt,
	getFileIcon,
} from "@intelligent-doc-qa/ui/lib/format";

interface Document {
	documentId: string;
	filename: string;
	fileSize: number;
	uploadTime: string | Date;
}

interface DocumentTableProps {
	documents: Document[] | undefined;
	isLoading: boolean;
	onDelete: (documentId: string, filename: string) => void;
	isDeleting: boolean;
}

export function DocumentTable({
	documents,
	isLoading,
	onDelete,
	isDeleting,
}: DocumentTableProps) {
	return (
		<div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
			<div className="flex items-center justify-between border-slate-100 border-b bg-slate-50/50 px-6 py-4">
				<h3
					className="font-bold text-indigo-950 text-lg"
					style={{ fontFamily: "Manrope, sans-serif" }}
				>
					Recent Uploads
				</h3>
				<button
					type="button"
					className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-200/50"
				>
					<span className="material-symbols-outlined">more_horiz</span>
				</button>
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
						) : !documents || documents.length === 0 ? (
							<tr>
								<td
									colSpan={5}
									className="px-6 py-16 text-center text-slate-400"
								>
									<span className="material-symbols-outlined mb-2 block text-4xl opacity-30">
										description
									</span>
									<p className="text-sm">
										No documents yet. Upload one to get started.
									</p>
								</td>
							</tr>
						) : (
							documents.map((doc) => (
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
										<div className="flex items-center justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
											<button
												type="button"
												onClick={() => onDelete(doc.documentId, doc.filename)}
												disabled={isDeleting}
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
			{documents && documents.length > 0 && (
				<div className="border-slate-100 border-t bg-slate-50/50 px-6 py-4">
					<p className="text-slate-500 text-sm">
						Showing{" "}
						<span className="font-bold text-indigo-950">
							{documents.length}
						</span>{" "}
						documents
					</p>
				</div>
			)}
		</div>
	);
}
