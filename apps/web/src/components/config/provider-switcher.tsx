import type { ProviderType } from "@/hooks/useProviderConfig";

const PROVIDERS: {
	value: ProviderType;
	label: string;
	sub: string;
	icon: string;
}[] = [
	{ value: "openai", label: "OpenAI", sub: "GPT-4o, GPT-3.5", icon: "cloud" },
	{
		value: "claude",
		label: "Claude",
		sub: "Sonnet, Opus, Haiku",
		icon: "neurology",
	},
	{
		value: "deepseek",
		label: "DeepSeek",
		sub: "DeepSeek-V2",
		icon: "psychology",
	},
	{
		value: "compatible",
		label: "Local Models",
		sub: "Llama 3, Mistral",
		icon: "dns",
	},
];

interface ProviderSwitcherProps {
	value: ProviderType;
	onChange: (v: ProviderType) => void;
}

export function ProviderSwitcher({ value, onChange }: ProviderSwitcherProps) {
	return (
		<section className="rounded-xl bg-white p-8 shadow-sm">
			<div className="mb-6 flex items-center justify-between">
				<h3
					className="font-bold text-slate-800 text-xl"
					style={{ fontFamily: "Manrope, sans-serif" }}
				>
					AI Service Provider
				</h3>
				<span className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700 text-xs uppercase tracking-wider">
					Active: {PROVIDERS.find((p) => p.value === value)?.label}
				</span>
			</div>
			<div className="grid grid-cols-2 gap-4 md:grid-cols-4">
				{PROVIDERS.map((p) => (
					<button
						key={p.value}
						type="button"
						onClick={() => onChange(p.value)}
						className={`group relative flex flex-col items-center rounded-xl border-2 p-6 transition-all ${
							value === p.value
								? "border-transparent bg-white shadow-md ring-2 ring-[#2b3896]"
								: "border-transparent bg-slate-50 hover:bg-indigo-50/50"
						}`}
					>
						{value === p.value && (
							<div className="absolute top-3 right-3">
								<span
									className="material-symbols-outlined text-[#2b3896] text-sm"
									style={{ fontVariationSettings: "'FILL' 1" }}
								>
									check_circle
								</span>
							</div>
						)}
						<div
							className={`mb-4 flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition-transform group-hover:scale-110 ${value === p.value ? "bg-[#2b3896]" : "bg-white"}`}
						>
							<span
								className={`material-symbols-outlined ${value === p.value ? "text-white" : "text-[#2b3896]"}`}
							>
								{p.icon}
							</span>
						</div>
						<span
							className={`font-bold text-sm ${value === p.value ? "text-[#2b3896]" : "text-slate-700"}`}
						>
							{p.label}
						</span>
						<span className="mt-1 text-center text-slate-400 text-xs">
							{p.sub}
						</span>
					</button>
				))}
			</div>
		</section>
	);
}
