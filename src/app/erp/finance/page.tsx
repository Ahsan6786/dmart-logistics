"use client";

import React, { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatINR } from "@/lib/utils";
import type { LedgerEntry } from "@/types/erp";

export default function FinancePage() {
  const invoices = useErpStore((s) => s.invoices);
  const expenses = useErpStore((s) => s.expenses);
  const vendors = useErpStore((s) => s.vendors);
  const ledgerEntries = useErpStore((s) => s.ledgerEntries);

  const summary = useMemo(() => {
    const revenue = invoices
      .filter((i) => i.status !== "Draft" && i.status !== "Cancelled")
      .reduce((s, i) => s + i.subtotal, 0);
    const gstCollected = invoices
      .filter((i) => i.status !== "Draft" && i.status !== "Cancelled")
      .reduce((s, i) => s + i.cgst + i.sgst, 0);
    const ar = invoices
      .filter((i) => i.status !== "Draft" && i.status !== "Cancelled")
      .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
    const ap = vendors.reduce((s, v) => s + v.outstandingAmount, 0);
    const totalExpenses = expenses
      .filter((e) => e.status === "Approved")
      .reduce((s, e) => s + e.amount, 0);

    const totalDebit = ledgerEntries.reduce((s, l) => s + l.debit, 0);
    const totalCredit = ledgerEntries.reduce((s, l) => s + l.credit, 0);

    return {
      revenue,
      gstCollected,
      ar,
      ap,
      totalExpenses,
      netProfit: revenue - totalExpenses,
      totalDebit,
      totalCredit,
      isBalanced: Math.abs(totalDebit - totalCredit) < 1,
    };
  }, [invoices, expenses, vendors, ledgerEntries]);

  const columns: ColumnDef<LedgerEntry, unknown>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { accessorKey: "voucherNo", header: "Voucher", cell: ({ row }) => <span className="font-mono text-xs">{row.original.voucherNo}</span> },
    { accessorKey: "accountName", header: "Account", cell: ({ row }) => <span className="text-xs font-medium">{row.original.accountName}</span> },
    { accessorKey: "accountType", header: "Type", cell: ({ row }) => <Badge>{row.original.accountType}</Badge> },
    { accessorKey: "description", header: "Narration", cell: ({ row }) => <span className="text-xs text-[#4B5563] max-w-[240px] truncate block">{row.original.description}</span> },
    { accessorKey: "debit", header: "Debit (INR)", cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.debit > 0 ? formatINR(row.original.debit) : "—"}</span> },
    { accessorKey: "credit", header: "Credit (INR)", cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.credit > 0 ? formatINR(row.original.credit) : "—"}</span> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance & Accounting"
        description="Profit & Loss, Accounts Receivable/Payable, GST summary, and double-entry demonstration ledger."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Finance & Accounting" }]}
      />

      <div className="px-4 py-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-md text-xs text-[#92400E]">
        <strong>Demonstration Accounting Notice:</strong> This module implements balanced double-entry demonstration records (Debit = Credit) for operational visibility. It is not a certified statutory accounting or GST filing system.
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Invoiced Revenue" value={formatINR(summary.revenue)} />
        <KpiCard label="Approved Expenses" value={formatINR(summary.totalExpenses)} tone="danger" />
        <KpiCard label="Net Operating P&L" value={formatINR(summary.netProfit)} tone={summary.netProfit >= 0 ? "success" : "danger"} />
        <KpiCard label="Accounts Receivable" value={formatINR(summary.ar)} tone="warning" />
        <KpiCard label="Accounts Payable" value={formatINR(summary.ap)} />
        <KpiCard label="Output GST (18%)" value={formatINR(summary.gstCollected)} tone="info" />
      </div>

      <Card>
        <CardHeader
          title="General Ledger Journal"
          subtitle={`Total Debits: ${formatINR(summary.totalDebit)} · Total Credits: ${formatINR(summary.totalCredit)}`}
          action={
            <Badge variant={summary.isBalanced ? "success" : "danger"}>
              {summary.isBalanced ? "Balanced (Dr = Cr)" : "Out of Balance"}
            </Badge>
          }
        />
        <CardBody className="p-0">
          <DataTable
            data={ledgerEntries as unknown as Record<string, unknown>[]}
            columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
            searchPlaceholder="Search voucher, account, narration..."
            exportFilename="logiflow-general-ledger"
          />
        </CardBody>
      </Card>
    </div>
  );
}
