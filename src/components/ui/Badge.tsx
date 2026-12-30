import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "info"
  | "success"
  | "warning"
  | "danger";

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  neutral: "bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]",
  info: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  success: "bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]",
  warning: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
};

export function getStatusVariant(status: string): BadgeVariant {
  const s = status.toLowerCase();
  if (
    s.includes("delivered") ||
    s.includes("completed") ||
    s.includes("paid") && !s.includes("unpaid") && !s.includes("partial") ||
    s.includes("active") && !s.includes("inactive") ||
    s.includes("available") ||
    s.includes("approved") ||
    s.includes("valid") ||
    s.includes("present") ||
    s.includes("good") ||
    s.includes("received")
  ) {
    return "success";
  }
  if (
    s.includes("in transit") ||
    s.includes("dispatched") ||
    s.includes("out for delivery") ||
    s.includes("assigned") ||
    s.includes("picked up") ||
    s.includes("confirmed") ||
    s.includes("sent") ||
    s.includes("submitted") ||
    s.includes("shipment created") ||
    s.includes("on trip")
  ) {
    return "info";
  }
  if (
    s.includes("pending") ||
    s.includes("partial") ||
    s.includes("maintenance") ||
    s.includes("at warehouse") ||
    s.includes("booked") ||
    s.includes("planned") ||
    s.includes("draft") ||
    s.includes("expiring") ||
    s.includes("low stock") ||
    s.includes("on leave") ||
    s.includes("requisition")
  ) {
    return "warning";
  }
  if (
    s.includes("delayed") ||
    s.includes("overdue") ||
    s.includes("cancelled") ||
    s.includes("rejected") ||
    s.includes("expired") ||
    s.includes("inactive") ||
    s.includes("unpaid") ||
    s.includes("critical") ||
    s.includes("absent") ||
    s.includes("out of stock")
  ) {
    return "danger";
  }
  return "neutral";
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant, className }: BadgeProps) {
  const resolvedVariant =
    variant ??
    (typeof children === "string" ? getStatusVariant(children) : "neutral");
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded border whitespace-nowrap leading-4",
        VARIANT_STYLES[resolvedVariant],
        className
      )}
    >
      {children}
    </span>
  );
}
