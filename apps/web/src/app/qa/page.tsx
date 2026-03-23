"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@intelligent-doc-qa/ui/components/page-header";
import { SessionList } from "@/components/qa/session-list";
import { ChatMessage } from "@/components/qa/chat-message";
import { useSessions } from "@/hooks/useSessions";
import { useChat } from "@/hooks/useChat";
import { useUploadDocument } from "@/hooks/useDocuments";
import { trpc } from "@/utils/trpc";

const SUGGESTIONS = ["Risk factors", "Competitor analysis", "Financial highlights"];

export default function QAPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionSearch, setSessionSearch] = useState("");
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [showDocPicker, setShowDocPicker] = useState(false);
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number } | null>(null);
  const router = useRouter();

  const { data: allDocs } = useQuery(trpc.documents.list.queryOptions());

  const { sessionList, refetchSessions, createSession, deleteSession, isCreating } = useSessions(
    sessionId,
    setSessionId,
  );

  const { question, setQuestion, pendingQuestion, history, isPending, messagesEndRef, submit, handleKeyDown } =
    useChat({ sessionId, setSessionId, refetchSessions, documentIds: selectedDocIds });

  const { fileInputRef, handleFileChange, isPending: isUploading } = useUploadDocument((documentId) => {
    toast.success("Document uploaded to knowledge base");
    setSelectedDocIds((prev) => [...prev, documentId]);
  });

  const filteredSessions = sessionSearch
    ? sessionList?.filter((s) =>
        (s.title ?? "New Session").toLowerCase().includes(sessionSearch.toLowerCase())
      )
    : sessionList;

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const selectedLabel =
    selectedDocIds.length === 0
      ? "All documents"
      : selectedDocIds.length === 1
        ? (allDocs?.find((d) => d.documentId === selectedDocIds[0])?.filename ?? "1 document")
        : `${selectedDocIds.length} documents`;

  const openPicker = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPickerPos({ top: rect.bottom + 6, left: rect.left });
    setShowDocPicker(true);
  };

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

      <div className="flex-1 flex flex-col overflow-hidden">
        <PageHeader
          title="Agent Q&A"
          actions={
            <button
              onClick={() => router.push("/documents")}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100/50 rounded-full hover:bg-slate-200/50 transition-colors"
            >
              <span className="material-symbols-outlined text-sm text-[#2b3896]">article</span>
              <span className="text-xs font-semibold text-slate-500">Knowledge Base</span>
              <span className="material-symbols-outlined text-xs text-slate-400">open_in_new</span>
            </button>
          }
        />

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scroll-smooth">
          {!sessionId ? (
            <EmptyState text="Create a new session or select one from the left to start asking questions." />
          ) : (
            <div className="max-w-3xl mx-auto space-y-8">
              {(!history || history.length === 0) && !isPending && (
                <EmptyState text="Ask questions about your uploaded documents to get intelligent answers." />
              )}
              {history?.map((turn) => <ChatMessage key={turn.turnId} turn={turn} />)}
              {isPending && (
                <div className="space-y-4">
                  {pendingQuestion && (
                    <div className="flex flex-col items-end gap-2">
                      <div className="bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white px-6 py-4 rounded-xl rounded-br-none shadow-md max-w-[85%]">
                        <p className="font-medium leading-relaxed">{pendingQuestion}</p>
                      </div>
                    </div>
                  )}
                  <ThinkingIndicator />
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-6 bg-gradient-to-t from-[#f8f9fa] via-[#f8f9fa] to-transparent shrink-0">
          <div className="max-w-4xl mx-auto relative group">
            <div className="flex items-center gap-2 mb-3 overflow-x-auto">
              {/* Document scope picker trigger */}
              <button
                onClick={openPicker}
                className={
                  "shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-colors " +
                  (selectedDocIds.length > 0
                    ? "bg-indigo-50 border-[#2b3896] text-[#2b3896]"
                    : "bg-white border-slate-200 text-slate-500 hover:border-slate-300")
                }
              >
                <span className="material-symbols-outlined text-sm">folder_open</span>
                <span className="max-w-[160px] truncate">{selectedLabel}</span>
                <span className="material-symbols-outlined text-xs">expand_more</span>
              </button>

              {/* Suggestion chips */}
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setQuestion(s)}
                  className="shrink-0 px-4 py-1.5 bg-white border border-slate-100 rounded-full text-xs font-bold text-slate-500 hover:border-[#2b3896] hover:text-[#2b3896] transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="relative bg-white shadow-2xl rounded-xl p-2 flex items-end gap-2 border border-slate-100/50 group-focus-within:ring-4 group-focus-within:ring-indigo-100 transition-all">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.pdf,.docx"
                className="hidden"
                onChange={handleFileChange}
                disabled={isUploading}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                title="Upload document to knowledge base"
                className="p-3 text-slate-400 hover:text-[#2b3896] transition-colors mb-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined">{isUploading ? "hourglass_empty" : "attach_file"}</span>
              </button>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isPending}
                className="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none text-slate-800 font-medium py-3 px-2 resize-none placeholder:text-slate-400"
                placeholder="Ask your intelligent assistant anything..."
                rows={1}
              />
              <div className="flex items-center gap-1 mb-0.5">
                <button
                  title="Voice input is not available"
                  disabled
                  className="p-3 text-slate-300 cursor-not-allowed"
                >
                  <span className="material-symbols-outlined">mic_off</span>
                </button>
                <button
                  onClick={submit}
                  disabled={!question.trim() || isPending}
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

      {/* Doc picker dropdown — fixed to escape overflow:hidden */}
      {showDocPicker && pickerPos && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowDocPicker(false)} />
          <div
            className="fixed z-50 bg-white border border-slate-200 rounded-xl shadow-xl p-2 min-w-[220px] max-h-64 overflow-y-auto"
            style={{ top: pickerPos.top, left: pickerPos.left }}
          >
            <p className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Search scope</p>
            <button
              onClick={() => { setSelectedDocIds([]); setShowDocPicker(false); }}
              className={"w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-50 " + (selectedDocIds.length === 0 ? "font-bold text-[#2b3896]" : "text-slate-600")}
            >
              <span className="material-symbols-outlined text-base">public</span>
              All documents
            </button>
            {(!allDocs || allDocs.length === 0) && (
              <p className="px-3 py-2 text-xs text-slate-400">No documents yet</p>
            )}
            {allDocs?.map((doc) => {
              const selected = selectedDocIds.includes(doc.documentId);
              return (
                <button
                  key={doc.documentId}
                  onClick={() => toggleDoc(doc.documentId)}
                  className={"w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-slate-50 " + (selected ? "font-bold text-[#2b3896]" : "text-slate-600")}
                >
                  <span className={"material-symbols-outlined text-base " + (selected ? "text-[#2b3896]" : "text-slate-400")}>
                    {selected ? "check_box" : "check_box_outline_blank"}
                  </span>
                  <span className="truncate">{doc.filename}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="max-w-3xl mx-auto text-center mt-20">
      <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 rounded-full text-xs font-bold mb-4">
        <span className="material-symbols-outlined text-sm">auto_awesome</span>Insight Mode Active
      </div>
      <h3 className="text-3xl font-bold tracking-tight text-slate-800 mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>
        How can I help you today?
      </h3>
      <p className="text-slate-500 font-medium">{text}</p>
    </div>
  );
}

function ThinkingIndicator() {
  return (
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
  );
}
