"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { Expense, ExpenseCategory } from "@/types/erp";

const CATEGORIES: ExpenseCategory[] = [
  "Fuel",
  "Driver",
  "Maintenance",
  "Toll",
  "Warehouse",
  "Other Operational",
];

export default function ExpensesPage() {
  const expenses = useErpStore((s) => s.expenses);
  const addExpense = useErpStore((s) => s.addExpense);
  const updateExpenseStatus = useErpStore((s) => s.updateExpenseStatus);
  const addToast = useErpStore((s) => s.addToast);

  const [catFilter, setCatFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [category, setCategory] = useState<ExpenseCategory>("Fuel");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("8500");
  const [referenceId, setReferenceId] = useState("MH-04-AA-1000");
  const [vendorName, setVendorName] = useState("IndianOil Fleet Card");

  const stats = useMemo(() => {
    const approved = expenses.filter((e) => e.status === "Approved").reduce((s, e) => s + e.amount, 0);
    const pending = expenses.filter((e) => e.status === "Pending").length;
    const fuel = expenses.filter((e) => e.category === "Fuel" && e.status === "Approved").reduce((s, e) => s + e.amount, 0);
    return { total: expenses.length, approved, pending, fuel };
  }, [expenses]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => (catFilter === "ALL" ? true : e.category === catFilter));
  }, [expenses, catFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `EXP-2026-${String(expenses.length + 1).padStart(4, "0")}`;
    addExpense({
      id,
      date: "2026-12-30",
      category,
      description,
      amount: Number(amount) || 0,
      referenceId,
      vendorName,
      submittedBy: "Operations Desk",
      status: "Pending",
    });
    addToast({ title: "Expense Submitted", description: `${id} awaiting approval.`, variant: "info" });
    setModalOpen(false);
    setDescription("");
  };

  const columns: ColumnDef<Expense, unknown>[] = [
    { accessorKey: "id", header: "Expense ID", cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-xs font-medium">{row.original.category}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-xs text-[#4B5563] max-w-[220px] truncate block">{row.original.description}</span> },
    { accessorKey: "referenceId", header: "Ref / Vehicle", cell: ({ row }) => <span className="font-mono text-xs">{row.original.referenceId}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-xs font-semibold tabular-nums">{formatINR(row.original.amount)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "actions",
      header: "Approval",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "Pending" ? (
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="sm" onClick={() => updateExpenseStatus(row.original.id, "Approved")}>
              Approve
            </Button>
            <Button variant="ghost" size="sm" onClick={() => updateExpenseStatus(row.original.id, "Rejected")}>
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[#6B7280]">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expense Management"
        description="Fuel, driver allowances, fleet maintenance, FASTag tolls, and warehouse operating expenses."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Expenses" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Entries" value={stats.total} />
        <KpiCard label="Approved Spend" value={formatINR(stats.approved)} />
        <KpiCard label="Fuel Spend" value={formatINR(stats.fuel)} tone="info" />
        <KpiCard label="Pending Approval" value={stats.pending} tone="warning" />
      </div>

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search expense ID, description, vehicle..."
        exportFilename="logiflow-expenses"
        toolbarExtra={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs">
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Operational Expense"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="exp-form">Submit Expense</Button>
          </>
        }
      >
        <form id="exp-form" onSubmit={handleCreate} className="space-y-3">
          <FieldWrapper label="Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Description" required>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Amount (INR)" required>
            <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Vehicle / Warehouse Ref" required>
            <Input value={referenceId} onChange={(e) => setReferenceId(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Vendor / Payee" required>
            <Input value={vendorName} onChange={(e) => setVendorName(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
