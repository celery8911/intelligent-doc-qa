import type { ProviderType } from "@/hooks/useProviderConfig";

const PROVIDERS: { value: ProviderType; label: string; sub: string; icon: string }[] = [
  { value: "openai", label: "OpenAI", sub: "GPT-4o, GPT-3.5", icon: "cloud" },
  { value: "claude", label: "Claude", sub: "Sonnet, Opus, Haiku", icon: "neurology" },
  { value: "deepseek", label: "DeepSeek", sub: "DeepSeek-V2", icon: "psychology" },
  { value: "compatible", label: "Local Models", sub: "Llama 3, Mistral", icon: "dns" },
];

interface ProviderSwitcherProps {
  value: ProviderType;
  onChange: (v: ProviderType) => void;
}

export function ProviderSwitcher({ value, onChange }: ProviderSwitcherProps) {
  return (
    <section className="bg-white rounded-xl p-8 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-slate-800" style={{ fontFamily: "Manrope, sans-serif" }}>
          AI Service Provider
        </h3>
        <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold uppercase tracking-wider">
          Active: {PROVIDERS.find((p) => p.value === value)?.label}
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {PROVIDERS.map((p) => (
          <button
            key={p.value}
            type="button"
            onClick={() => onChange(p.value)}
            className={`group relative flex flex-col items-center p-6 rounded-xl transition-all border-2 ${
              value === p.value
                ? "bg-white ring-2 ring-[#2b3896] border-transparent shadow-md"
                : "bg-slate-50 border-transparent hover:bg-indigo-50/50"
            }`}
          >
            {value === p.value && (
              <div className="absolute top-3 right-3">
                <span className="material-symbols-outlined text-[#2b3896] text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
              </div>
            )}
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 shadow-sm transition-transform group-hover:scale-110 ${value === p.value ? "bg-[#2b3896]" : "bg-white"}`}>
              <span className={`material-symbols-outlined ${value === p.value ? "text-white" : "text-[#2b3896]"}`}>{p.icon}</span>
            </div>
            <span className={`font-bold text-sm ${value === p.value ? "text-[#2b3896]" : "text-slate-700"}`}>{p.label}</span>
            <span className="text-xs text-slate-400 mt-1 text-center">{p.sub}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
