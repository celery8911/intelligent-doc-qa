import * as React from "react";

interface PageHeaderProps {
  title?: React.ReactNode;
  breadcrumb?: { label: string; href?: string }[];
  searchPlaceholder?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  breadcrumb,
  searchPlaceholder = "Search...",
  actions,
}: PageHeaderProps) {
  return (
    <header className="w-full h-16 sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-100/50 flex items-center justify-between px-8 shrink-0">
      <div className="flex items-center gap-2">
        {breadcrumb
          ? breadcrumb.map((crumb, i) => (
              <React.Fragment key={i}>
                {i > 0 && <span className="text-sm font-medium text-slate-400">/</span>}
                <span
                  className={
                    i === breadcrumb.length - 1
                      ? "text-sm font-bold text-indigo-900"
                      : "text-sm font-medium text-slate-400"
                  }
                >
                  {crumb.label}
                </span>
              </React.Fragment>
            ))
          : title && (
              <span className="text-lg font-bold text-indigo-900" style={{ fontFamily: "Manrope, sans-serif" }}>
                {title}
              </span>
            )}
      </div>
      <div className="flex items-center gap-6">
        <div className="relative hidden lg:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
            search
          </span>
          <input
            className="pl-10 pr-4 py-2 bg-slate-100/50 border-none rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 w-64 placeholder:text-slate-400"
            placeholder={searchPlaceholder}
            type="text"
          />
        </div>
        <div className="flex items-center gap-1 text-slate-500">
          <button className="p-2 hover:text-indigo-900 transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 hover:text-indigo-900 transition-colors">
            <span className="material-symbols-outlined">account_circle</span>
          </button>
        </div>
        {actions && <div className="flex items-center gap-3">{actions}</div>}
      </div>
    </header>
  );
}
