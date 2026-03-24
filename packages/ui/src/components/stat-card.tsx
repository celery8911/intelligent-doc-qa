import type * as React from "react";

interface StatCardProps {
	icon: React.ReactNode;
	iconBg?: string;
	label: string;
	value: React.ReactNode;
	badge?: React.ReactNode;
}

export function StatCard({
	icon,
	iconBg = "bg-indigo-50",
	label,
	value,
	badge,
}: StatCardProps) {
	return (
		<div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
			<div className="mb-4 flex items-center justify-between">
				<div className={`p-2 ${iconBg} rounded-lg`}>{icon}</div>
				{badge && <div>{badge}</div>}
			</div>
			<p className="font-medium text-slate-500 text-sm">{label}</p>
			<p
				className="mt-1 font-bold text-3xl text-indigo-950"
				style={{ fontFamily: "Manrope, sans-serif" }}
			>
				{value}
			</p>
		</div>
	);
}
