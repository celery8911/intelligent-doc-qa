"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

export default function QAPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: sessionList, refetch: refetchSessions } = useQuery(trpc.sessions.list.queryOptions());

  const { data: history, refetch: refetchHistory } = useQuery({
    ...trpc.sessions.getHistory.queryOptions({ sessionId: sessionId ?? "" }),
    enabled: !!sessionId,
  });

  const createSessionMutation = useMutation(
    trpc.sessions.create.mutationOptions({
      onSuccess: (session) => {
        setSessionId(session.sessionId);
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

  const askMutation = useMutation(
    trpc.qa.ask.mutationOptions({
      onSuccess: () => { refetchHistory(); refetchSessions(); setQuestion(""); setPendingQuestion(null); },
      onError: (err) => { toast.error(err.message); setPendingQuestion(null); },
    }),
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const handleSubmit = () => {
    if (!question.trim() || !sessionId || askMutation.isPending) return;
    const q = question.trim();
    setPendingQuestion(q);
    setQuestion("");
    askMutation.mutate({ question: q, sessionId });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const suggestions = ["Risk factors", "Competitor analysis", "Export to PDF"];

  const formatSessionLabel = (s: { sessionId: string; createdAt: Date | string; turnCount: number; title?: string | null }) => {
    const d = new Date(s.createdAt);
    return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${s.turnCount} msg${s.turnCount !== 1 ? "s" : ""}`;
  };

  const formatSessionTitle = (s: { title?: string | null }) => {
    if (!s.title) return "New Session";
    return s.title.length > 28 ? s.title.slice(0, 28) + "…" : s.title;
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Session sidebar */}
      <aside className="w-56 shrink-0 flex flex-col border-r border-slate-100 bg-slate-50/50 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <button
            onClick={() => createSessionMutation.mutate()}
            disabled={createSessionMutation.isPending}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-[#2b3896] to-[#4551af] text-white font-bold rounded-full text-sm shadow hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-sm">add</span>
            New Session
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {!sessionList || sessionList.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">No sessions yet</p>
          ) : (
            sessionList.map((s) => (
              <div
                key={s.sessionId}
                onClick={() => setSessionId(s.sessionId)}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                  sessionId === s.sessionId
                    ? "bg-white shadow-sm text-indigo-700 font-bold"
                    : "text-slate-500 hover:bg-white/70 hover:text-slate-700"
                }`}
              >
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold truncate">{formatSessionTitle(s)}</p>
                  <p className="text-[10px] text-slate-400 truncate">{formatSessionLabel(s)}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteSessionMutation.mutate({ sessionId: s.sessionId }); }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all shrink-0"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main chat */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* TopNavBar */}
        <header className="w-full h-16 sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-100/50 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-bold text-[#2b3896] tracking-tight" style={{ fontFamily: "Manrope, sans-serif" }}>Agent Q&amp;A</h2>
            <div className="h-4 w-px bg-slate-200 mx-2" />
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100/50 rounded-full cursor-pointer hover:bg-slate-200/50 transition-colors">
              <span className="material-symbols-outlined text-sm text-[#2b3896]">article</span>
              <span className="text-xs font-semibold text-slate-500">Knowledge Base</span>
              <span className="material-symbols-outlined text-xs text-slate-400">expand_more</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">search</span>
              <input className="pl-10 pr-4 py-2 bg-slate-100/50 border-none rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 w-64 placeholder:text-slate-400" placeholder="Search insights..." type="text" />
            </div>
            <div className="flex items-center gap-1">
              <button className="p-2 text-slate-500 hover:text-[#2b3896] transition-colors"><span className="material-symbols-outlined">notifications</span></button>
              <button className="p-2 text-slate-500 hover:text-[#2b3896] transition-colors"><span className="material-symbols-outlined">account_circle</span></button>
            </div>
          </div>
        </header>

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scroll-smooth">
          {!sessionId ? (
            <div className="max-w-3xl mx-auto text-center mt-20">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-full text-xs font-bold mb-4">
                <span className="material-symbols-outlined text-sm">auto_awesome</span>Insight Mode Active
              </div>
              <h3 className="text-3xl font-bold tracking-tight text-slate-800 mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>How can I help you today?</h3>
              <p className="text-slate-500 font-medium">Create a new session or select one from the left to start asking questions.</p>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-8">
              {(!history || history.length === 0) && !askMutation.isPending && (
                <div className="text-center mt-12">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-full text-xs font-bold mb-4">
                    <span className="material-symbols-outlined text-sm">auto_awesome</span>Insight Mode Active
                  </div>
                  <h3 className="text-3xl font-bold tracking-tight text-slate-800 mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>How can I help you today?</h3>
                  <p className="text-slate-500 font-medium">Ask questions about your uploaded documents to get intelligent answers.</p>
                </div>
              )}

              {history?.map((turn) => (
                <div key={turn.turnId} className="space-y-4">
                  <div className="flex flex-col items-end gap-2">
                    <div className="bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white px-6 py-4 rounded-xl rounded-br-none shadow-md max-w-[85%]">
                      <p className="font-medium leading-relaxed">{turn.question}</p>
                    </div>
                  </div>
                  <div className="flex gap-4 max-w-[90%]">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-1">
                      <span className="material-symbols-outlined text-[#2b3896] text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>smart_toy</span>
                    </div>
                    <div className="bg-white text-slate-800 px-6 py-4 rounded-xl rounded-bl-sm shadow-sm border border-slate-100 flex-1">
                      <p className="leading-relaxed mb-3">{turn.answer}</p>
                      {turn.sources && turn.sources.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                          {turn.sources.map((src, i) => (
                            <div key={i} className="p-2 bg-slate-50 rounded-lg border-l-4 border-[#2b3896]">
                              <p className="text-[10px] font-bold text-slate-400 uppercase mb-0.5">Source</p>
                              <p className="text-xs font-semibold text-[#2b3896] truncate">{src}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <button className="text-xs flex items-center gap-1 px-3 py-1.5 bg-slate-100 rounded-full font-bold text-[#2b3896] hover:bg-[#2b3896] hover:text-white transition-all">
                          <span className="material-symbols-outlined text-xs">thumb_up</span> Helpful
                        </button>
                        <button className="text-xs flex items-center gap-1 px-3 py-1.5 bg-slate-100 rounded-full font-bold text-slate-500 hover:bg-slate-200 transition-all">
                          <span className="material-symbols-outlined text-xs">content_copy</span> Copy
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {askMutation.isPending && (
                <div className="space-y-4">
                  {/* 立即显示用户问题 */}
                  {pendingQuestion && (
                    <div className="flex flex-col items-end gap-2">
                      <div className="bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white px-6 py-4 rounded-xl rounded-br-none shadow-md max-w-[85%]">
                        <p className="font-medium leading-relaxed">{pendingQuestion}</p>
                      </div>
                    </div>
                  )}
                  {/* AI 思考动画 */}
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[#2b3896] text-sm animate-pulse" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 bg-[#2b3896] rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-1.5 h-1.5 bg-[#2b3896] rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-1.5 h-1.5 bg-[#2b3896] rounded-full animate-bounce" />
                    </div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Assistant is thinking...</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-6 bg-gradient-to-t from-[#f8f9fa] via-[#f8f9fa] to-transparent shrink-0">
          <div className="max-w-4xl mx-auto relative group">
            <div className="flex gap-2 mb-4 overflow-x-auto">
              {suggestions.map((s) => (
                <button key={s} onClick={() => setQuestion(s)} className="shrink-0 px-4 py-1.5 bg-white border border-slate-100 rounded-full text-xs font-bold text-slate-500 hover:border-[#2b3896] hover:text-[#2b3896] transition-colors">
                  {s}
                </button>
              ))}
            </div>
            <div className="relative bg-white shadow-2xl rounded-xl p-2 flex items-end gap-2 border border-slate-100/50 group-focus-within:ring-4 group-focus-within:ring-indigo-100 transition-all">
              <button className="p-3 text-slate-400 hover:text-[#2b3896] transition-colors mb-0.5">
                <span className="material-symbols-outlined">attach_file</span>
              </button>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={askMutation.isPending || !sessionId}
                className="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none text-slate-800 font-medium py-3 px-2 resize-none placeholder:text-slate-400"
                placeholder={sessionId ? "Ask your intelligent assistant anything..." : "Create or select a session to start..."}
                rows={1}
              />
              <div className="flex items-center gap-1 mb-0.5">
                <button className="p-3 text-slate-400 hover:text-[#2b3896] transition-colors">
                  <span className="material-symbols-outlined">mic</span>
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!question.trim() || askMutation.isPending || !sessionId}
                  className="w-12 h-12 flex items-center justify-center bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                </button>
              </div>
            </div>
            <p className="text-center text-[10px] text-slate-400 mt-3 font-medium uppercase tracking-widest">
              The Intelligent Layer may produce inaccurate information about people, places, or facts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
