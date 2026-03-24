export function InsightBanner() {
	return (
		<div className="group relative mt-12 flex items-center gap-6 overflow-hidden rounded-3xl border border-indigo-100 bg-indigo-50/50 p-8">
			<div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/40 blur-3xl transition-transform duration-700 group-hover:scale-110" />
			<div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
				<span className="material-symbols-outlined text-3xl text-indigo-600">
					lightbulb
				</span>
			</div>
			<div className="relative z-10">
				<h4
					className="font-bold text-indigo-900 text-lg"
					style={{ fontFamily: "Manrope, sans-serif" }}
				>
					AI Intelligence Layer Insight
				</h4>
				<p className="mt-1 text-indigo-900/70 leading-relaxed">
					Organize your documents into clusters to improve AI response accuracy
					by up to 15%.{" "}
					<a
						href="https://docs.example.com/auto-tag"
						className="font-bold underline transition-colors hover:text-indigo-600"
						target="_blank"
						rel="noreferrer"
					>
						Auto-tag now
					</a>
				</p>
			</div>
		</div>
	);
}
