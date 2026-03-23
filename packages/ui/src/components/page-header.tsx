"use client";

import * as React from "react";

interface PageHeaderProps {
  title?: React.ReactNode;
  breadcrumb?: { label: string; href?: string }[];
  actions?: React.ReactNode;
}

export function PageHeader({ title, breadcrumb, actions }: PageHeaderProps) {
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
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </header>
  );
}
