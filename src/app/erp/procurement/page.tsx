"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { PurchaseOrder, PurchaseRequisition } from "@/types/erp";

export default function ProcurementPage() {
  const requisitions = useErpStore((s) => s.requisitions);
  const purchaseOrders = useErpStore((s) => s.purchaseOrders);
  const vendors = useErpStore((s) => s.vendors);
  const addRequisition = useErpStore((s) => s.addRequisition);
  const updateRequisitionStatus = useErpStore((s) => s.updateRequisitionStatus);
  const addPurchaseOrder = useErpStore((s) => s.addPurchaseOrder);
  const updatePurchaseOrderStatus = useErpStore((s) => s.updatePurchaseOrderStatus);
  const addToast = useErpStore((s) => s.addToast);

  const [tab, setTab] = useState("pos");
  const [reqModal, setReqModal] = useState(false);
  const [poModal, setPoModal] = useState(false);

  const [reqDept, setReqDept] = useState("Fleet");
  const [reqItems, setReqItems] = useState("");
  const [reqCost, setReqCost] = useState("45000");
  const [reqPriority, setReqPriority] = useState<"Normal" | "Urgent">("Normal");

  const [poVendorId, setPoVendorId] = useState(vendors[0]?.id ?? "");
  const [poItems, setPoItems] = useState("");
  const [poSubtotal, setPoSubtotal] = useState("65000");

  const handleCreateReq = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `PR-2026-${String(requisitions.length + 1).padStart(3, "0")}`;
    addRequisition({
      id,
      requestedBy: "Operations Desk",
      department: reqDept,
      date: "2026-12-30",
      itemSummary: reqItems,
      estimatedCost: Number(reqCost) || 10000,
      priority: reqPriority,
      status: "Requisition",
    });
    addToast({ title: "Requisition Created", description: id, variant: "success" });
    setReqModal(false);
    setReqItems("");
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const v = vendors.find((vn) => vn.id === poVendorId);
    const sub = Number(poSubtotal) || 10000;
    const gst = Math.round(sub * 0.18);
    const id = `PO-2026-${String(purchaseOrders.length + 1).padStart(4, "0")}`;
    addPurchaseOrder({
      id,
      vendorId: poVendorId,
      vendorName: v?.name ?? "Vendor",
      requisitionId: null,
      orderDate: "2026-12-30",
      expectedDate: "2027-01-06",
      itemsSummary: poItems,
      subtotal: sub,
      gstAmount: gst,
      totalAmount: sub + gst,
      status: "Draft",
    });
    addToast({ title: "Purchase Order Created", description: id, variant: "success" });
    setPoModal(false);
    setPoItems("");
  };

  const poCols: ColumnDef<PurchaseOrder, unknown>[] = [
    { accessorKey: "id", header: "PO Number", cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span> },
    { accessorKey: "vendorName", header: "Supplier", cell: ({ row }) => <span className="text-xs font-medium">{row.original.vendorName}</span> },
    { accessorKey: "itemsSummary", header: "Items", cell: ({ row }) => <span className="text-xs text-[#4B5563] max-w-[200px] truncate block">{row.original.itemsSummary}</span> },
    { accessorKey: "orderDate", header: "Order Date", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.orderDate)}</span> },
    { accessorKey: "totalAmount", header: "Total (incl. GST)", cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.totalAmount)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "workflow",
      header: "Action",
      enableSorting: false,
      cell: ({ row }) => {
        const st = row.original.status;
        const next: PurchaseOrder["status"] | null =
          st === "Draft"
            ? "Approved"
            : st === "Approved"
              ? "Ordered"
              : st === "Ordered"
                ? "Goods Received"
                : st === "Goods Received"
                  ? "Completed"
                  : null;
        if (!next) return <span className="text-xs text-[#6B7280]">Closed</span>;
        return (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              updatePurchaseOrderStatus(row.original.id, next);
              addToast({ title: "PO Updated", description: `${row.original.id} → ${next}`, variant: "info" });
            }}
          >
            {next === "Goods Received" ? "Receive Goods" : `Mark ${next}`}
          </Button>
        );
      },
    },
  ];

  const reqCols: ColumnDef<PurchaseRequisition, unknown>[] = [
    { accessorKey: "id", header: "Req ID", cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span> },
    { accessorKey: "department", header: "Department", cell: ({ row }) => <span className="text-xs">{row.original.department}</span> },
    { accessorKey: "itemSummary", header: "Requested Items", cell: ({ row }) => <span className="text-xs font-medium">{row.original.itemSummary}</span> },
    { accessorKey: "estimatedCost", header: "Est. Cost", cell: ({ row }) => <span className="text-xs tabular-nums">{formatINR(row.original.estimatedCost)}</span> },
    { accessorKey: "priority", header: "Priority", cell: ({ row }) => <Badge variant={row.original.priority === "Urgent" ? "danger" : "neutral"}>{row.original.priority}</Badge> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "action",
      header: "Workflow",
      enableSorting: false,
      cell: ({ row }) => {
        const r = row.original;
        if (r.status === "Requisition") {
          return (
            <Button variant="secondary" size="sm" onClick={() => updateRequisitionStatus(r.id, "Approved")}>
              Approve
            </Button>
          );
        }
        if (r.status === "Approved") {
          return (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const v = vendors[0];
                const gst = Math.round(r.estimatedCost * 0.18);
                addPurchaseOrder({
                  id: `PO-2026-${String(purchaseOrders.length + 1).padStart(4, "0")}`,
                  vendorId: v.id,
                  vendorName: v.name,
                  requisitionId: r.id,
                  orderDate: "2026-12-30",
                  expectedDate: "2027-01-05",
                  itemsSummary: r.itemSummary,
                  subtotal: r.estimatedCost,
                  gstAmount: gst,
                  totalAmount: r.estimatedCost + gst,
                  status: "Ordered",
                });
                updateRequisitionStatus(r.id, "Converted to PO");
                addToast({ title: "Converted to PO", description: `PO created from ${r.id}`, variant: "success" });
              }}
            >
              Convert to PO
            </Button>
          );
        }
        return <span className="text-xs text-[#6B7280]">—</span>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Procurement"
        description="Purchase requisitions, supplier selection, approval workflow, and goods receipt."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Procurement" }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setReqModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              New Requisition
            </Button>
            <Button variant="primary" onClick={() => setPoModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              Create PO
            </Button>
          </>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "pos", label: "Purchase Orders", count: purchaseOrders.length },
          { id: "reqs", label: "Purchase Requisitions", count: requisitions.length },
        ]}
      />

      {tab === "pos" ? (
        <DataTable
          data={purchaseOrders as unknown as Record<string, unknown>[]}
          columns={poCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search PO number, vendor, items..."
          exportFilename="logiflow-purchase-orders"
        />
      ) : (
        <DataTable
          data={requisitions as unknown as Record<string, unknown>[]}
          columns={reqCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search requisition ID, department..."
          exportFilename="logiflow-requisitions"
        />
      )}

      <Modal
        open={reqModal}
        onClose={() => setReqModal(false)}
        title="New Purchase Requisition"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReqModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="req-form">Submit Requisition</Button>
          </>
        }
      >
        <form id="req-form" onSubmit={handleCreateReq} className="space-y-3">
          <FieldWrapper label="Department" required>
            <Select value={reqDept} onChange={(e) => setReqDept(e.target.value)}>
              <option value="Fleet">Fleet</option>
              <option value="Warehouse">Warehouse</option>
              <option value="Operations">Operations</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Item Summary" required>
            <Input value={reqItems} onChange={(e) => setReqItems(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Estimated Cost (INR)" required>
            <Input type="number" value={reqCost} onChange={(e) => setReqCost(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Priority">
            <Select value={reqPriority} onChange={(e) => setReqPriority(e.target.value as "Normal" | "Urgent")}>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent</option>
            </Select>
          </FieldWrapper>
        </form>
      </Modal>

      <Modal
        open={poModal}
        onClose={() => setPoModal(false)}
        title="Create Purchase Order"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPoModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="po-form">Create PO</Button>
          </>
        }
      >
        <form id="po-form" onSubmit={handleCreatePO} className="space-y-3">
          <FieldWrapper label="Vendor" required>
            <Select value={poVendorId} onChange={(e) => setPoVendorId(e.target.value)}>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.name} ({v.category})</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Items Summary" required>
            <Input value={poItems} onChange={(e) => setPoItems(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Subtotal (INR, excl. 18% GST)" required>
            <Input type="number" value={poSubtotal} onChange={(e) => setPoSubtotal(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
