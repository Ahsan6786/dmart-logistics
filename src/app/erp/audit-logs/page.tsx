"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";
import type { AuditLog } from "@/types/erp";

export default function AuditLogsPage() {
  const auditLogs = useErpStore((s) => s.auditLogs);

  const columns: ColumnDef<AuditLog, unknown>[] = [
    { accessorKey: "timestamp", header: "Timestamp", cell: ({ row }) => <span className="text-xs tabular-nums text-[#6B7280]">{formatDateTime(row.original.timestamp)}</span> },
    { accessorKey: "user", header: "User / Role", cell: ({ row }) => <div className="text-xs"><div className="font-medium">{row.original.user}</div><div className="text-[11px] text-[#6B7280]">{row.original.role}</div></div> },
    { accessorKey: "module", header: "Module", cell: ({ row }) => <Badge variant="neutral">{row.original.module}</Badge> },
    { accessorKey: "action", header: "Action", cell: ({ row }) => <span className="text-xs font-semibold text-[#172B4D]">{row.original.action}</span> },
    { accessorKey: "entityId", header: "Entity ID", cell: ({ row }) => <span className="font-mono text-xs text-[#2563EB]">{row.original.entityId}</span> },
    { accessorKey: "details", header: "Details", cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.details}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Logs"
        description="Chronological log of all create, update, delete, and status actions performed in LogiFlow ERP."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Audit Logs" }]}
      />

      <DataTable
        data={auditLogs as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search user, action, module, entity ID..."
        exportFilename="logiflow-audit-logs"
      />
    </div>
  );
}
