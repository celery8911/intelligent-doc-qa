"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { trpc } from "@/utils/trpc";

type ProviderType = "openai" | "claude" | "deepseek" | "compatible";

const PROVIDERS = [
  { value: "openai" as ProviderType, label: "OpenAI", sub: "GPT-4o, GPT-3.5", icon: "cloud" },
  { value: "claude" as ProviderType, label: "Claude", sub: "Sonnet, Opus, Haiku", icon: "neurology" },
  { value: "deepseek" as ProviderType, label: "DeepSeek", sub: "DeepSeek-V2", icon: "psychology" },
  { value: "compatible" as ProviderType, label: "Local Models", sub: "Llama 3, Mistral", icon: "dns" },
];

export default function ConfigPage() {
  const [providerType, setProviderType] = useState<ProviderType>("openai");
  const [apiBase, setApiBase] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [modelName, setModelName] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const { data: config } = useQuery(trpc.config.getProvider.queryOptions());

  useEffect(() => {
    if (config) {
      setProviderType(config.providerType as ProviderType);
      setApiBase(config.apiBase ?? "");
      setModelName(config.modelName ?? "");
      setIsDirty(false); // reset after loading saved config
    }
  }, [config]);

  const saveMutation = useMutation(
    trpc.config.saveProvider.mutationOptions({
      onSuccess: () => { toast.success("配置已保存"); setIsDirty(false); },
      onError: (err) => toast.error(err.message),
    }),
  );

  const handleSave = () => {
    saveMutation.mutate({ providerType, apiBase, apiKey, modelName });
  };

  const markDirty = () => setIsDirty(true);

  return (
    <>
      {/* TopNavBar */}
      <header className="w-full h-16 sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-100/50 flex items-center justify-between px-8">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-indigo-900" style={{ fontFamily: "Manrope, sans-serif" }}>The Intelligent Layer</span>
        </div>
        <div className="flex items-center gap-6">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
            <input className="pl-10 pr-4 py-2 bg-slate-100/50 border-none rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 w-64 placeholder:text-slate-400" placeholder="Search configuration..." type="text" />
          </div>
          <div className="flex items-center gap-4 text-slate-500">
            <button className="hover:text-indigo-600 transition-colors"><span className="material-symbols-outlined">notifications</span></button>
            <button className="hover:text-indigo-600 transition-colors"><span className="material-symbols-outlined">account_circle</span></button>
          </div>
        </div>
      </header>

      <main className="p-8 flex-1 pb-32">
        <div className="max-w-6xl mx-auto">
          <header className="mb-10">
            <h2 className="text-4xl font-extrabold text-slate-800 tracking-tight mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>System Configuration</h2>
            <p className="text-slate-500 font-medium">Manage AI service providers, API orchestration, and model infrastructure.</p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left column */}
            <div className="lg:col-span-8 space-y-8">
              {/* Provider Switcher */}
              <section className="bg-white rounded-xl p-8 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-slate-800" style={{ fontFamily: "Manrope, sans-serif" }}>AI Service Provider</h3>
                  <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold uppercase tracking-wider">
                    Active: {PROVIDERS.find(p => p.value === providerType)?.label}
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {PROVIDERS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => { setProviderType(p.value); markDirty(); }}
                      className={`group relative flex flex-col items-center p-6 rounded-xl transition-all border-2 ${
                        providerType === p.value
                          ? "bg-white ring-2 ring-[#2b3896] border-transparent shadow-md"
                          : "bg-slate-50 border-transparent hover:bg-indigo-50/50"
                      }`}
                    >
                      {providerType === p.value && (
                        <div className="absolute top-3 right-3">
                          <span className="material-symbols-outlined text-[#2b3896] text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        </div>
                      )}
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 shadow-sm transition-transform group-hover:scale-110 ${providerType === p.value ? "bg-[#2b3896]" : "bg-white"}`}>
                        <span className={`material-symbols-outlined ${providerType === p.value ? "text-white" : "text-[#2b3896]"}`}>{p.icon}</span>
                      </div>
                      <span className={`font-bold text-sm ${providerType === p.value ? "text-[#2b3896]" : "text-slate-700"}`}>{p.label}</span>
                      <span className="text-xs text-slate-400 mt-1 text-center">{p.sub}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* API Orchestration */}
              <section className="bg-white rounded-xl p-8 shadow-sm">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-[#2b3896]">
                    <span className="material-symbols-outlined">vpn_key</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800" style={{ fontFamily: "Manrope, sans-serif" }}>API Orchestration</h3>
                </div>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-500">API Endpoint URL</label>
                      <input
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800"
                        type="text"
                        value={apiBase}
                        onChange={(e) => { setApiBase(e.target.value); markDirty(); }}
                        placeholder="https://api.openai.com/v1"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-slate-500">Model Version</label>
                      <input
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200 text-slate-800"
                        type="text"
                        value={modelName}
                        onChange={(e) => { setModelName(e.target.value); markDirty(); }}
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
                        onChange={(e) => { setApiKey(e.target.value); markDirty(); }}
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
            </div>

            {/* Right column */}
            <div className="lg:col-span-4 space-y-8">
              {/* System Health */}
              <section className="bg-slate-100/80 rounded-xl p-6">
                <h3 className="font-bold text-slate-800 mb-4" style={{ fontFamily: "Manrope, sans-serif" }}>System Health</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">Gateway Status</span>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />ONLINE
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">Latency</span>
                    <span className="text-sm font-bold text-slate-800">142ms</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">Tokens/Min</span>
                    <span className="text-sm font-bold text-slate-800">42,000</span>
                  </div>
                </div>
                <button className="w-full mt-6 py-3 bg-white text-[#2b3896] font-bold rounded-xl text-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-sm">bolt</span>Test Connection
                </button>
              </section>

              {/* Runtime Limits */}
              <section className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-6" style={{ fontFamily: "Manrope, sans-serif" }}>Runtime Limits</h3>
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Temperature</span><span>0.7</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#2b3896] rounded-full" style={{ width: "70%" }} />
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between text-xs font-bold uppercase text-slate-500">
                      <span>Max Tokens</span><span>4096</span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#4858ab] rounded-full" style={{ width: "45%" }} />
                    </div>
                  </div>
                  <div className="pt-2">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="w-10 h-5 bg-[#2b3896]/20 rounded-full relative transition-colors group-hover:bg-[#2b3896]/30">
                        <div className="absolute left-6 top-0.5 w-4 h-4 bg-[#2b3896] rounded-full transition-all" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">Stream Responses</span>
                    </label>
                  </div>
                </div>
              </section>

              {/* Danger Zone */}
              <section className="p-6 bg-red-50/50 rounded-xl border border-dashed border-red-200">
                <h3 className="text-red-800 font-bold mb-2 text-sm flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">warning</span>Reset Configuration
                </h3>
                <p className="text-xs text-red-600 mb-4 leading-relaxed">This will purge all API keys and revert to system defaults.</p>
                <button className="text-xs font-bold text-red-700 hover:underline">Purge Local Storage</button>
              </section>
            </div>
          </div>
        </div>
      </main>

      {/* Floating footer */}
      {isDirty && (
        <div className="fixed bottom-8 right-8 left-72 z-50">
          <div className="bg-white/80 backdrop-blur-xl border border-slate-200/50 p-4 rounded-2xl shadow-2xl flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm text-slate-500">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />Unsaved changes detected
              </span>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => setIsDirty(false)} className="px-6 py-2.5 text-slate-500 font-bold text-sm hover:bg-slate-100 rounded-full transition-colors">Discard</button>
              <button
                onClick={handleSave}
                disabled={saveMutation.isPending}
                className="px-10 py-2.5 bg-gradient-to-r from-[#2b3896] to-[#4551af] text-white font-bold rounded-full text-sm shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-sm">save</span>
                {saveMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
