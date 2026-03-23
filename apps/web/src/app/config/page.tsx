"use client";

import { PageHeader } from "@intelligent-doc-qa/ui/components/page-header";
import { useProviderConfig } from "@/hooks/useProviderConfig";
import { ProviderSwitcher } from "@/components/config/provider-switcher";
import { ApiOrchestration } from "@/components/config/api-orchestration";
import { SystemHealth, RuntimeLimits, DangerZone } from "@/components/config/system-health";

export default function ConfigPage() {
  const { providerType, setProviderType, apiBase, setApiBase, apiKey, setApiKey, modelName, setModelName, isDirty, setIsDirty, save, isSaving } = useProviderConfig();

  return (
    <>
      <PageHeader title="The Intelligent Layer" searchPlaceholder="Search configuration..." />

      <main className="p-8 flex-1 pb-32">
        <div className="max-w-6xl mx-auto">
          <header className="mb-10">
            <h2 className="text-4xl font-extrabold text-slate-800 tracking-tight mb-2" style={{ fontFamily: "Manrope, sans-serif" }}>
              System Configuration
            </h2>
            <p className="text-slate-500 font-medium">Manage AI service providers, API orchestration, and model infrastructure.</p>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              <ProviderSwitcher value={providerType} onChange={setProviderType} />
              <ApiOrchestration
                apiBase={apiBase} apiKey={apiKey} modelName={modelName}
                onApiBaseChange={setApiBase} onApiKeyChange={setApiKey} onModelNameChange={setModelName}
              />
            </div>
            <div className="lg:col-span-4 space-y-8">
              <SystemHealth />
              <RuntimeLimits />
              <DangerZone />
            </div>
          </div>
        </div>
      </main>

      {isDirty && (
        <div className="fixed bottom-8 right-8 left-72 z-50">
          <div className="bg-white/80 backdrop-blur-xl border border-slate-200/50 p-4 rounded-2xl shadow-2xl flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm text-slate-500">
              <span className="w-2 h-2 rounded-full bg-amber-500" />Unsaved changes detected
            </span>
            <div className="flex items-center gap-4">
              <button onClick={() => setIsDirty(false)} className="px-6 py-2.5 text-slate-500 font-bold text-sm hover:bg-slate-100 rounded-full transition-colors">Discard</button>
              <button onClick={save} disabled={isSaving} className="px-10 py-2.5 bg-gradient-to-r from-[#2b3896] to-[#4551af] text-white font-bold rounded-full text-sm shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2 disabled:opacity-60">
                <span className="material-symbols-outlined text-sm">save</span>
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
