"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useUploadDocument } from "@/hooks/useDocuments";

export default function Sidebar() {
	const pathname = usePathname();
	const router = useRouter();
	const { fileInputRef, handleFileChange, isPending } = useUploadDocument(() =>
		router.push("/documents"),
	);

	const navItems = [
		{ href: "/documents", icon: "description", label: "Documents" },
		{ href: "/qa", icon: "forum", label: "Agent Q&A" },
		{ href: "/config", icon: "settings", label: "Settings" },
	];

	return (
		<aside className="fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r-0 bg-slate-50 p-4">
			<div className="mb-8 px-4">
				<h1
					className="font-bold text-indigo-900 text-xl tracking-tight"
					style={{ fontFamily: "Manrope, sans-serif" }}
				>
					Cognitive Gallery
				</h1>
				<p className="mt-1 font-medium text-slate-500 text-xs uppercase tracking-widest">
					AI Assistant
				</p>
			</div>

			<nav className="flex flex-1 flex-col gap-1">
				{navItems.map(({ href, icon, label }) => {
					const isActive =
						pathname === href || (href === "/documents" && pathname === "/");
					return (
						<Link
							key={href}
							href={href}
							className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-all duration-200 ${
								isActive
									? "scale-[0.98] bg-white font-bold text-indigo-700"
									: "text-slate-500 hover:bg-slate-200/50 hover:text-indigo-600"
							}`}
						>
							<span className="material-symbols-outlined">{icon}</span>
							<span className="font-medium">{label}</span>
						</Link>
					);
				})}
			</nav>

			<div className="mt-auto px-2">
				<input
					ref={fileInputRef}
					type="file"
					accept=".txt,.md,.pdf,.docx"
					className="hidden"
					onChange={handleFileChange}
					disabled={isPending}
				/>
				<button
					type="button"
					onClick={() => fileInputRef.current?.click()}
					disabled={isPending}
					className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2b3896] to-[#4551af] px-4 py-3 font-bold text-white shadow-lg transition-opacity hover:opacity-90"
				>
					<span className="material-symbols-outlined text-sm">add</span>
					{isPending ? "上传中..." : "Upload Document"}
				</button>

				<div className="mt-6 flex items-center gap-3 border-slate-200 border-t px-2 pt-4">
					<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 text-sm">
						<span className="material-symbols-outlined text-lg">person</span>
					</div>
					<div className="flex-1 overflow-hidden">
						<p className="truncate font-bold text-indigo-900 text-sm">
							Local User
						</p>
						<p className="truncate text-slate-500 text-xs">Self-hosted</p>
					</div>
					<button
						type="button"
						onClick={() => toast.info("Account settings coming soon.")}
						className="shrink-0 p-1 text-slate-400 transition-colors hover:text-indigo-600"
					>
						<span className="material-symbols-outlined text-sm">more_vert</span>
					</button>
				</div>
			</div>
		</aside>
	);
}
