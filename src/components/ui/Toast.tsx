"use client";

import React from "react";
import { X } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { cn } from "@/lib/utils";

const VARIANT_BORDER = {
  success: "border-l-[#059669]",
  info: "border-l-[#2563EB]",
  warning: "border-l-[#D97706]",
  danger: "border-l-[#DC2626]",
};

export function ToastContainer() {
  const toasts = useErpStore((s) => s.toasts);
  const dismissToast = useErpStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "bg-white border border-[#E5E7EB] border-l-4 rounded-md shadow-md px-3.5 py-2.5 flex items-start justify-between gap-2",
            VARIANT_BORDER[t.variant]
          )}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#172B4D]">
              {t.title}
            </div>
            {t.description && (
              <div className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">
                {t.description}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-[#9CA3AF] hover:text-[#172B4D] p-0.5 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
