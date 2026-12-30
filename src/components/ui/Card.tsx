import React from "react";
import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        "bg-white border border-[#E5E7EB] rounded-lg overflow-hidden min-w-0",
        className
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeader({ title, subtitle, action, className }: CardHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-3 border-b border-[#E5E7EB]",
        className
      )}
    >
      <div className="min-w-0">
        <h3 className="text-[13px] font-semibold text-[#172B4D] leading-5 truncate">
          {title}
        </h3>
        {subtitle && (
          <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className }: CardProps) {
  return <div className={cn("p-4 min-w-0", className)}>{children}</div>;
}
