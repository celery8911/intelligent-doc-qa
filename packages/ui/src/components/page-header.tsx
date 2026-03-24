"use client";

import * as React from "react";

interface PageHeaderProps {
	title?: React.ReactNode;
	breadcrumb?: { label: string; href?: string }[];
	actions?: React.ReactNode;
}

export function PageHeader({ title, breadcrumb, actions }: PageHeaderProps) {
	return (
		<header className="sticky top-0 z-40 flex h-16 w-full shrink-0 items-center justify-between border-slate-100/50 border-b bg-white/70 px-8 backdrop-blur-xl">
			<div className="flex items-center gap-2">
				{breadcrumb
					? breadcrumb.map((crumb, i) => (
							<React.Fragment key={i}>
								{i > 0 && (
									<span className="font-medium text-slate-400 text-sm">/</span>
								)}
								<span
									className={
										i === breadcrumb.length - 1
											? "font-bold text-indigo-900 text-sm"
											: "font-medium text-slate-400 text-sm"
									}
								>
									{crumb.label}
								</span>
							</React.Fragment>
						))
					: title && (
							<span
								className="font-bold text-indigo-900 text-lg"
								style={{ fontFamily: "Manrope, sans-serif" }}
							>
								{title}
							</span>
						)}
			</div>
			{actions && <div className="flex items-center gap-3">{actions}</div>}
		</header>
	);
}
