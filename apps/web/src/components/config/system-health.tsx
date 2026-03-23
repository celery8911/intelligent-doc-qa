"use client";

import { useState } from "react";
import { env } from "@intelligent-doc-qa/env/web";

export function SystemHealth() {
  const [status, setStatus] = useState<"idle" | "testing" | "ok" | "error">("idle");
  const [latency, setLatency] = useState<number | null>(null);

  const handleTest = async () => {
    setStatus("testing");
    const start = Date.now();
    try {
      const res = await fetch(`${env.NEXT_PUBLIC_SERVER_URL}/trpc/healthCheck?batch=1&input=%7B%7D`);
      if (!res.ok) throw new Error("not ok");
      setLatency(Date.now() - start);
      setStatus("ok");
    } catch {
      setStatus("error");
      setLatency(null);
    }
  };

  const statusColor = status === "ok" ? "text-emerald-600" : status === "error" ? "text-red-600" : "text-emerald-600";
  const statusLabel = status === "ok" ? "ONLINE" : status === "error" ? "ERROR" : "ONLINE";
  const dotColor = status === "error" ? "bg-red-500" : "bg-emerald-500";

  return (
    <section className="bg-slate-100/80 rounded-xl p-6">
      <h3 className="font-bold text-slate-800 mb-4" style={{ fontFamily: "Manrope, sans-serif" }}>
        System Health
      </h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">Gateway Status</span>
          <span className={`flex items-center gap-1.5 text-xs font-bold ${statusColor}`}>
            <span className={`w-2 h-2 rounded-full ${dotColor} ${status !== "error" ? "animate-pulse" : ""}`} />
            {statusLabel}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">Latency</span>
          <span className="text-sm font-bold text-slate-800">
            {latency !== null ? `${latency}ms` : "—"}
          </span>
        </div>
      </div>
      <button
        onClick={handleTest}
        disabled={status === "testing"}
        className="w-full mt-6 py-3 bg-white text-[#2b3896] font-bold rounded-xl text-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <span className="material-symbols-outlined text-sm">bolt</span>
        {status === "testing" ? "Testing..." : "Test Connection"}
      </button>
    </section>
  );
}

export function RuntimeLimits() {
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [stream, setStream] = useState(true);

  return (
    <section className="bg-white rounded-xl p-6 shadow-sm">
      <h3 className="font-bold text-slate-800 mb-6" style={{ fontFamily: "Manrope, sans-serif" }}>
        Runtime Limits
      </h3>
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-500">
            <span>Temperature</span><span>{temperature.toFixed(1)}</span>
          </div>
          <input
            type="range" min={0} max={1} step={0.1}
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-full accent-[#2b3896] cursor-pointer"
          />
        </div>
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-bold uppercase text-slate-500">
            <span>Max Tokens</span><span>{maxTokens.toLocaleString()}</span>
          </div>
          <input
            type="range" min={256} max={8192} step={256}
            value={maxTokens}
            onChange={(e) => setMaxTokens(parseInt(e.target.value))}
            className="w-full accent-[#4858ab] cursor-pointer"
          />
        </div>
        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer group">
            <button
              role="switch"
              aria-checked={stream}
              onClick={() => setStream((v) => !v)}
              className={`w-10 h-5 rounded-full relative transition-colors ${stream ? "bg-[#2b3896]" : "bg-slate-300"}`}
            >
              <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${stream ? "left-5" : "left-0.5"}`} />
            </button>
            <span className="text-sm font-medium text-slate-700">Stream Responses</span>
          </label>
        </div>
      </div>
    </section>
  );
}

export function DangerZone() {
  const handlePurge = () => {
    if (!window.confirm("This will clear all locally stored API keys and settings. Continue?")) return;
    localStorage.clear();
    window.location.reload();
  };

  return (
    <section className="p-6 bg-red-50/50 rounded-xl border border-dashed border-red-200">
      <h3 className="text-red-800 font-bold mb-2 text-sm flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">warning</span>Reset Configuration
      </h3>
      <p className="text-xs text-red-600 mb-4 leading-relaxed">
        This will purge all API keys and revert to system defaults.
      </p>
      <button
        onClick={handlePurge}
        className="text-xs font-bold text-red-700 hover:underline"
      >
        Purge Local Storage
      </button>
    </section>
  );
}
