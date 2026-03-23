"use client";

import { useState } from "react";

interface ApiOrchestrationProps {
  apiBase: string;
  apiKey: string;
  modelName: string;
  onApiBaseChange: (v: string) => void;
  onApiKeyChange: (v: string) => void;
  onModelNameChange: (v: string) => void;
}

export function ApiOrchestration({
  apiBase, apiKey, modelName,
  onApiBaseChange, onApiKeyChange, onModelNameChange,
}: ApiOrchestrationProps) {
  const [showKey, setShowKey] = useState(false);

  return (
    <section className="bg-white rounded-xl p-8 shadow-sm">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-[#2b3896]">
          <span className="material-symbols-outlined">vpn_key</span>
        </div>
        <h3 className="text-xl font-bold text-slate-800" style={{ fontFamily: "Manrope, sans-serif" }}>
          API Orchestration
        </h3>
      </div>
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-500">API Endpoint URL</label>
            <input
              className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800"
              type="text"
              value={apiBase}
              onChange={(e) => onApiBaseChange(e.target.value)}
              placeholder="https://api.openai.com/v1"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-500">Model Version</label>
            <input
              className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800"
              type="text"
              value={modelName}
              onChange={(e) => onModelNameChange(e.target.value)}
              placeholder="gpt-4o"
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="block text-sm font-bold text-slate-500">Secret API Key</label>
            <button onClick={() => setShowKey(!showKey)} className="text-xs text-[#2b3896] font-bold cursor-pointer hover:underline">
              {showKey ? "Hide Key" : "Reveal Key"}
            </button>
          </div>
          <div className="relative">
            <input
              className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800 tracking-widest"
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="sk-..."
            />
            <button onClick={() => setShowKey(!showKey)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
              <span className="material-symbols-outlined">{showKey ? "visibility" : "visibility_off"}</span>
            </button>
          </div>
          <p className="text-xs text-slate-400 pt-1 italic">API keys are encrypted using AES-256 before storage.</p>
        </div>
      </div>
    </section>
  );
}
