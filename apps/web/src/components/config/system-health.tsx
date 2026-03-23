export function SystemHealth() {
  return (
    <section className="bg-slate-100/80 rounded-xl p-6">
      <h3 className="font-bold text-slate-800 mb-4" style={{ fontFamily: "Manrope, sans-serif" }}>
        System Health
      </h3>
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
  );
}

export function RuntimeLimits() {
  return (
    <section className="bg-white rounded-xl p-6 shadow-sm">
      <h3 className="font-bold text-slate-800 mb-6" style={{ fontFamily: "Manrope, sans-serif" }}>
        Runtime Limits
      </h3>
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
  );
}

export function DangerZone() {
  return (
    <section className="p-6 bg-red-50/50 rounded-xl border border-dashed border-red-200">
      <h3 className="text-red-800 font-bold mb-2 text-sm flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">warning</span>Reset Configuration
      </h3>
      <p className="text-xs text-red-600 mb-4 leading-relaxed">
        This will purge all API keys and revert to system defaults.
      </p>
      <button className="text-xs font-bold text-red-700 hover:underline">Purge Local Storage</button>
    </section>
  );
}
