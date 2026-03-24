"use client";

interface Session {
	sessionId: string;
	createdAt: Date | string;
	turnCount: number;
	title?: string | null;
}

interface SessionListProps {
	sessions: Session[] | undefined;
	activeSessionId: string | null;
	onSelect: (id: string) => void;
	onDelete: (id: string) => void;
	onNew: () => void;
	isCreating: boolean;
	search?: string;
	onSearchChange?: (v: string) => void;
}

function formatLabel(s: Session) {
	const d = new Date(s.createdAt);
	return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${s.turnCount} msg${s.turnCount !== 1 ? "s" : ""}`;
}

function formatTitle(s: Session) {
	if (!s.title) return "New Session";
	return s.title.length > 28 ? `${s.title.slice(0, 28)}…` : s.title;
}

export function SessionList({
	sessions,
	activeSessionId,
	onSelect,
	onDelete,
	onNew,
	isCreating,
	search = "",
	onSearchChange,
}: SessionListProps) {
	return (
		<aside className="flex w-56 shrink-0 flex-col overflow-hidden border-slate-100 border-r bg-slate-50/50">
			<div className="space-y-2 border-slate-100 border-b p-4">
				<button
					onClick={onNew}
					disabled={isCreating}
					type="button"
					className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2b3896] to-[#4551af] px-4 py-2.5 font-bold text-sm text-white shadow transition-opacity hover:opacity-90 disabled:opacity-60"
				>
					<span className="material-symbols-outlined text-sm">add</span>
					New Session
				</button>
				{onSearchChange && (
					<div className="relative">
						<span className="material-symbols-outlined absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400 text-sm">
							search
						</span>
						<input
							value={search}
							onChange={(e) => onSearchChange(e.target.value)}
							placeholder="Search sessions..."
							className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
						/>
					</div>
				)}
			</div>
			<div className="flex-1 space-y-1 overflow-y-auto p-2">
				{!sessions || sessions.length === 0 ? (
					<p className="py-6 text-center text-slate-400 text-xs">
						{search ? "No sessions match" : "No sessions yet"}
					</p>
				) : (
					sessions.map((s) => (
						<div
							key={s.sessionId}
							className={`group flex items-center justify-between rounded-lg px-3 py-2.5 transition-all ${
								activeSessionId === s.sessionId
									? "bg-white font-bold text-indigo-700 shadow-sm"
									: "text-slate-500 hover:bg-white/70 hover:text-slate-700"
							}`}
						>
							<button
								type="button"
								onClick={() => onSelect(s.sessionId)}
								className="flex-1 overflow-hidden text-left"
							>
								<p className="truncate font-semibold text-xs">
									{formatTitle(s)}
								</p>
								<p className="truncate text-[10px] text-slate-400">
									{formatLabel(s)}
								</p>
							</button>
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									onDelete(s.sessionId);
								}}
								className="shrink-0 p-1 text-slate-400 opacity-0 transition-all hover:text-red-500 group-hover:opacity-100"
							>
								<span className="material-symbols-outlined text-sm">
									delete
								</span>
							</button>
						</div>
					))
				)}
			</div>
		</aside>
	);
}
