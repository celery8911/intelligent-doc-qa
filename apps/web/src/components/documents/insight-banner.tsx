export function InsightBanner() {
  return (
    <div className="mt-12 p-8 bg-indigo-50/50 rounded-3xl border border-indigo-100 flex items-center gap-6 relative overflow-hidden group">
      <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/40 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
      <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center shadow-sm relative z-10">
        <span className="material-symbols-outlined text-3xl text-indigo-600">lightbulb</span>
      </div>
      <div className="relative z-10">
        <h4 className="font-bold text-indigo-900 text-lg" style={{ fontFamily: "Manrope, sans-serif" }}>
          AI Intelligence Layer Insight
        </h4>
        <p className="text-indigo-900/70 leading-relaxed mt-1">
          Organize your documents into clusters to improve AI response accuracy by up to 15%.{" "}
          <a href="#" className="font-bold underline hover:text-indigo-600 transition-colors">
            Auto-tag now
          </a>
        </p>
      </div>
    </div>
  );
}
