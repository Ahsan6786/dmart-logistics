"use client";

import React, { useMemo, useState } from "react";
import { Plus, Printer, Eye, CreditCard } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatINR, triggerPrint } from "@/lib/utils";
import type { Invoice, InvoicePayment, InvoiceStatus } from "@/types/erp";

export default function InvoicingPage() {
  const invoices = useErpStore((s) => s.invoices);
  const customers = useErpStore((s) => s.customers);
  const shipments = useErpStore((s) => s.shipments);
  const settings = useErpStore((s) => s.settings);
  const addInvoice = useErpStore((s) => s.addInvoice);
  const recordInvoicePayment = useErpStore((s) => s.recordInvoicePayment);
  const addToast = useErpStore((s) => s.addToast);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<Invoice | null>(null);
  const [payTarget, setPayTarget] = useState<Invoice | null>(null);

  const [custId, setCustId] = useState(customers[0]?.id ?? "");
  const [shpId, setShpId] = useState(shipments[0]?.id ?? "");
  const [lineDesc, setLineDesc] = useState("Freight & Logistics Services");
  const [lineAmount, setLineAmount] = useState("52000");
  const [invStatus, setInvStatus] = useState<InvoiceStatus>("Sent");

  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<InvoicePayment["mode"]>("NEFT");
  const [payRef, setPayRef] = useState("UTR2026991100");

  const stats = useMemo(() => {
    const valid = invoices.filter((i) => i.status !== "Cancelled");
    const totalBilled = valid.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = valid.reduce((s, i) => s + i.paidAmount, 0);
    const overdue = valid.filter((i) => i.status === "Overdue").length;
    return {
      count: invoices.length,
      totalBilled,
      totalCollected,
      outstanding: totalBilled - totalCollected,
      overdue,
    };
  }, [invoices]);

  const filtered = useMemo(() => {
    return invoices.filter((i) => (statusFilter === "ALL" ? true : i.status === statusFilter));
  }, [invoices, statusFilter]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === custId);
    const sub = Number(lineAmount) || 10000;
    const cgst = Math.round(sub * 0.09);
    const sgst = Math.round(sub * 0.09);
    const total = sub + cgst + sgst;
    const id = `INV-2026-${String(invoices.length + 1).padStart(4, "0")}`;
    addInvoice({
      id,
      customerId: custId,
      customerName: cust?.name ?? "Customer",
      customerGstin: cust?.gstin ?? "",
      shipmentId: shpId || null,
      issueDate: "2026-12-30",
      dueDate: "2027-01-29",
      lineItems: [{ description: lineDesc, qty: 1, rate: sub, amount: sub }],
      subtotal: sub,
      cgst,
      sgst,
      totalAmount: total,
      paidAmount: invStatus === "Paid" ? total : 0,
      status: invStatus,
      payments: [],
    });
    addToast({ title: "Invoice Generated", description: `${id} created.`, variant: "success" });
    setCreateOpen(false);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) return;
    recordInvoicePayment(payTarget.id, {
      id: `PAY-${Date.now()}`,
      date: "2026-12-30",
      amount: amt,
      mode: payMode,
      reference: payRef,
    });
    addToast({ title: "Payment Recorded", description: `${formatINR(amt)} applied to ${payTarget.id}`, variant: "success" });
    setPayTarget(null);
  };

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: "id", header: "Invoice No.", cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span> },
    { accessorKey: "customerName", header: "Customer", cell: ({ row }) => <span className="text-xs font-medium max-w-[180px] truncate block">{row.original.customerName}</span> },
    { accessorKey: "issueDate", header: "Issue / Due", cell: ({ row }) => <span className="text-xs tabular-nums text-[#4B5563]">{formatDate(row.original.issueDate)} → {formatDate(row.original.dueDate)}</span> },
    { accessorKey: "totalAmount", header: "Total (incl. GST)", cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.totalAmount)}</span> },
    { accessorKey: "paidAmount", header: "Paid", cell: ({ row }) => <span className="text-xs tabular-nums text-[#065F46]">{formatINR(row.original.paidAmount)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setPreviewTarget(row.original)} className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer" title="Preview / Print">
            <Eye className="w-3.5 h-3.5" />
          </button>
          {row.original.status !== "Paid" && row.original.status !== "Cancelled" && (
            <button
              type="button"
              onClick={() => {
                setPayTarget(row.original);
                setPayAmount(String(row.original.totalAmount - row.original.paidAmount));
              }}
              className="p-1 text-[#4B5563] hover:text-[#059669] cursor-pointer"
              title="Record Payment"
            >
              <CreditCard className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Invoicing"
        description="GST-compliant billing, LogiFlow branded invoice preview, PDF print, and payment reconciliation."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Invoicing" }]}
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Create Invoice
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Invoices" value={stats.count} />
        <KpiCard label="Total Billed" value={formatINR(stats.totalBilled)} />
        <KpiCard label="Collected" value={formatINR(stats.totalCollected)} tone="success" />
        <KpiCard label="Outstanding" value={formatINR(stats.outstanding)} tone="warning" subtext={`${stats.overdue} overdue`} />
      </div>

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search invoice number, customer..."
        exportFilename="logiflow-invoices"
        toolbarExtra={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs">
            <option value="ALL">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
            <option value="Overdue">Overdue</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        }
      />

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create GST Tax Invoice"
        subtitle="Automatically computes 9% CGST + 9% SGST (18% GST)."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="inv-form">Generate Invoice</Button>
          </>
        }
      >
        <form id="inv-form" onSubmit={handleCreateInvoice} className="space-y-3">
          <FieldWrapper label="Customer" required>
            <Select value={custId} onChange={(e) => setCustId(e.target.value)}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.gstin})</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Linked Shipment (Optional)">
            <Select value={shpId} onChange={(e) => setShpId(e.target.value)}>
              <option value="">None</option>
              {shipments.slice(0, 40).map((s) => (
                <option key={s.id} value={s.id}>{s.id} — {s.origin} → {s.destination}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Line Item Description" required>
            <Input value={lineDesc} onChange={(e) => setLineDesc(e.target.value)} required />
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Taxable Amount (INR)" required>
              <Input type="number" value={lineAmount} onChange={(e) => setLineAmount(e.target.value)} required />
            </FieldWrapper>
            <FieldWrapper label="Initial Status" required>
              <Select value={invStatus} onChange={(e) => setInvStatus(e.target.value as InvoiceStatus)}>
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Paid">Paid</option>
              </Select>
            </FieldWrapper>
          </div>
        </form>
      </Modal>

      {/* Invoice Preview & Print Modal */}
      <Modal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title={`Tax Invoice — ${previewTarget?.id ?? ""}`}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewTarget(null)}>Close</Button>
            <Button variant="primary" onClick={triggerPrint}>
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </Button>
          </>
        }
      >
        {previewTarget && (
          <div className="p-5 border border-[#E5E7EB] rounded bg-white text-xs space-y-5 print-full">
            <div className="flex justify-between items-start border-b border-[#E5E7EB] pb-4">
              <div>
                <div className="text-base font-bold text-[#172B4D]">{settings.companyName}</div>
                <div className="text-[#6B7280] mt-0.5">{settings.address}</div>
                <div className="font-mono text-[11px] text-[#4B5563] mt-1">GSTIN: {settings.gstin} · PAN: {settings.pan}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-semibold text-[#2563EB]">TAX INVOICE</div>
                <div className="font-mono font-semibold mt-0.5">{previewTarget.id}</div>
                <div className="text-[#6B7280]">Issued: {formatDate(previewTarget.issueDate)}</div>
                <div className="text-[#6B7280]">Due: {formatDate(previewTarget.dueDate)}</div>
              </div>
            </div>

            <div className="flex justify-between">
              <div>
                <div className="text-[11px] uppercase text-[#6B7280] font-semibold">Billed To</div>
                <div className="font-semibold text-[#172B4D] mt-0.5">{previewTarget.customerName}</div>
                <div className="font-mono text-[11px] text-[#4B5563]">GSTIN: {previewTarget.customerGstin}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase text-[#6B7280] font-semibold">Status</div>
                <div className="mt-1"><Badge>{previewTarget.status}</Badge></div>
              </div>
            </div>

            <table className="w-full border-collapse border border-[#E5E7EB]">
              <thead>
                <tr className="bg-[#F7F8FA] border-b border-[#E5E7EB]">
                  <th className="p-2 text-left">Description</th>
                  <th className="p-2 text-right">Qty</th>
                  <th className="p-2 text-right">Rate</th>
                  <th className="p-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {previewTarget.lineItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="p-2">{item.description}</td>
                    <td className="p-2 text-right tabular-nums">{item.qty}</td>
                    <td className="p-2 text-right tabular-nums">{formatINR(item.rate)}</td>
                    <td className="p-2 text-right tabular-nums font-medium">{formatINR(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-64 space-y-1.5">
                <div className="flex justify-between"><span className="text-[#6B7280]">Subtotal</span><span className="tabular-nums">{formatINR(previewTarget.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">CGST (9%)</span><span className="tabular-nums">{formatINR(previewTarget.cgst)}</span></div>
                <div className="flex justify-between"><span className="text-[#6B7280]">SGST (9%)</span><span className="tabular-nums">{formatINR(previewTarget.sgst)}</span></div>
                <div className="flex justify-between pt-1.5 border-t border-[#E5E7EB] font-semibold text-sm">
                  <span>Total</span><span className="tabular-nums">{formatINR(previewTarget.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-[#065F46]"><span>Paid</span><span className="tabular-nums">{formatINR(previewTarget.paidAmount)}</span></div>
                <div className="flex justify-between font-semibold text-[#92400E]">
                  <span>Balance Due</span><span className="tabular-nums">{formatINR(previewTarget.totalAmount - previewTarget.paidAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Record Payment — ${payTarget?.id ?? ""}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button variant="primary" type="submit" form="pay-form">Apply Payment</Button>
          </>
        }
      >
        <form id="pay-form" onSubmit={handleRecordPayment} className="space-y-3">
          <FieldWrapper label="Payment Amount (INR)" required>
            <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Payment Mode" required>
            <Select value={payMode} onChange={(e) => setPayMode(e.target.value as InvoicePayment["mode"])}>
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="UTR / Reference" required>
            <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
