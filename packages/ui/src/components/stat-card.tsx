import * as React from "react";

interface StatCardProps {
  icon: React.ReactNode;
  iconBg?: string;
  label: string;
  value: React.ReactNode;
  badge?: React.ReactNode;
}

export function StatCard({ icon, iconBg = "bg-indigo-50", label, value, badge }: StatCardProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-2 ${iconBg} rounded-lg`}>{icon}</div>
        {badge && <div>{badge}</div>}
      </div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="text-3xl font-bold mt-1 text-indigo-950" style={{ fontFamily: "Manrope, sans-serif" }}>
        {value}
      </p>
    </div>
  );
}
