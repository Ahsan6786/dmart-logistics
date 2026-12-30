import React from "react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: "default" | "success" | "warning" | "danger" | "info";
  className?: string;
}

const TONE_INDICATOR: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "text-[#172B4D]",
  info: "text-[#2563EB]",
  success: "text-[#065F46]",
  warning: "text-[#92400E]",
  danger: "text-[#991B1B]",
};

export function KpiCard({
  label,
  value,
  subtext,
  tone = "default",
  className,
}: KpiCardProps) {
  return (
    <div
      className={cn(
        "bg-white border border-[#E5E7EB] rounded-lg px-3.5 py-3 min-w-0 overflow-hidden",
        className
      )}
    >
      <div
        className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280] truncate"
        title={label}
      >
        {label}
      </div>
      <div
        className={cn(
          "mt-1 text-base sm:text-lg font-semibold tabular-nums leading-6 truncate",
          TONE_INDICATOR[tone]
        )}
        title={String(value)}
      >
        {value}
      </div>
      {subtext && (
        <div
          className="mt-0.5 text-[11px] text-[#6B7280] truncate"
          title={subtext}
        >
          {subtext}
        </div>
      )}
    </div>
  );
}
