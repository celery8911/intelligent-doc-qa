"use client";

import { useState } from "react";

interface Turn {
  turnId: string;
  question: string;
  answer: string;
  sources: string[];
}

interface ChatMessageProps {
  turn: Turn;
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
        <div className="bg-gradient-to-br from-[#2b3896] to-[#4551af] text-white px-6 py-4 rounded-xl rounded-br-none shadow-md max-w-[85%]">
          <p className="font-medium leading-relaxed">{turn.question}</p>
        </div>
      </div>
      <div className="flex gap-4 max-w-[90%]">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-1">
          <span
            className="material-symbols-outlined text-[#2b3896] text-sm"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            smart_toy
          </span>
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
            <button
              onClick={() => setHelpful(true)}
              className={`text-xs flex items-center gap-1 px-3 py-1.5 rounded-full font-bold transition-all ${
                helpful
                  ? "bg-[#2b3896] text-white"
                  : "bg-slate-100 text-[#2b3896] hover:bg-[#2b3896] hover:text-white"
              }`}
            >
              <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: helpful ? "'FILL' 1" : "'FILL' 0" }}>thumb_up</span>
              {helpful ? "Thanks!" : "Helpful"}
            </button>
            <button
              onClick={handleCopy}
              className={`text-xs flex items-center gap-1 px-3 py-1.5 rounded-full font-bold transition-all ${
                copied
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              <span className="material-symbols-outlined text-xs">{copied ? "check" : "content_copy"}</span>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
