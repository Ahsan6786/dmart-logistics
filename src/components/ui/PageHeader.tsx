import React from "react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB] mb-4 no-print min-w-0">
      <h1 className="text-[15px] sm:text-lg font-semibold text-[#172B4D] tracking-tight truncate min-w-0 flex-1">
        {title}
      </h1>
      {actions && (
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
