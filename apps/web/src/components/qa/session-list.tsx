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
  return s.title.length > 28 ? s.title.slice(0, 28) + "…" : s.title;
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
    <aside className="w-56 shrink-0 flex flex-col border-r border-slate-100 bg-slate-50/50 overflow-hidden">
      <div className="p-4 border-b border-slate-100 space-y-2">
        <button
          onClick={onNew}
          disabled={isCreating}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-[#2b3896] to-[#4551af] text-white font-bold rounded-full text-sm shadow hover:opacity-90 transition-opacity disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          New Session
        </button>
        {onSearchChange && (
          <div className="relative">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search sessions..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200 placeholder:text-slate-400"
            />
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {!sessions || sessions.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            {search ? "No sessions match" : "No sessions yet"}
          </p>
        ) : (
          sessions.map((s) => (
            <div
              key={s.sessionId}
              onClick={() => onSelect(s.sessionId)}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                activeSessionId === s.sessionId
                  ? "bg-white shadow-sm text-indigo-700 font-bold"
                  : "text-slate-500 hover:bg-white/70 hover:text-slate-700"
              }`}
            >
              <div className="overflow-hidden">
                <p className="text-xs font-semibold truncate">{formatTitle(s)}</p>
                <p className="text-[10px] text-slate-400 truncate">{formatLabel(s)}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(s.sessionId); }}
                className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all shrink-0"
              >
                <span className="material-symbols-outlined text-sm">delete</span>
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
