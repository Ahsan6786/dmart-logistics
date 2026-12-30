"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { Order, OrderStatus, OrderType } from "@/types/erp";

const orderSchema = z.object({
  orderType: z.enum(["Sales Order", "Transport Order", "Delivery Order", "Purchase Order"]),
  customerId: z.string().min(1, "Party is required"),
  origin: z.string().min(2, "Origin required"),
  destination: z.string().min(2, "Destination required"),
  expectedDate: z.string().min(1, "Expected date required"),
  itemsCount: z.coerce.number().min(1),
  totalAmount: z.coerce.number().min(100),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

export default function OrdersPage() {
  const orders = useErpStore((s) => s.orders);
  const customers = useErpStore((s) => s.customers);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const shipments = useErpStore((s) => s.shipments);
  const addOrder = useErpStore((s) => s.addOrder);
  const updateOrderStatus = useErpStore((s) => s.updateOrderStatus);
  const deleteOrder = useErpStore((s) => s.deleteOrder);
  const addShipment = useErpStore((s) => s.addShipment);
  const addToast = useErpStore((s) => s.addToast);

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema) as never,
    defaultValues: {
      orderType: "Sales Order",
      customerId: customers[0]?.id ?? "",
      origin: "Mumbai",
      destination: "Bengaluru",
      expectedDate: "2027-01-04",
      itemsCount: 12,
      totalAmount: 85000,
      notes: "",
    },
  });

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (typeFilter !== "ALL" && o.orderType !== typeFilter) return false;
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      return true;
    });
  }, [orders, typeFilter, statusFilter]);

  const onCreateOrder = (values: OrderFormValues) => {
    const cust = customers.find((c) => c.id === values.customerId);
    const id = `ORD-2026-${String(orders.length + 1).padStart(4, "0")}`;
    const newOrder: Order = {
      id,
      orderType: values.orderType as OrderType,
      customerId: values.customerId,
      partyName: cust?.name ?? "Enterprise Client",
      orderDate: "2026-12-30",
      expectedDate: values.expectedDate,
      origin: values.origin,
      destination: values.destination,
      itemsCount: values.itemsCount,
      totalAmount: values.totalAmount,
      status: "Draft",
      linkedShipmentId: null,
      notes: values.notes ?? "",
    };
    addOrder(newOrder);
    addToast({ title: "Order Created", description: `${id} saved as Draft.`, variant: "success" });
    setModalOpen(false);
    reset();
  };

  const handleAdvanceWorkflow = (order: Order) => {
    if (order.status === "Draft") {
      updateOrderStatus(order.id, "Submitted");
      addToast({ title: "Order Submitted", description: `${order.id} submitted for approval.`, variant: "info" });
    } else if (order.status === "Submitted") {
      updateOrderStatus(order.id, "Approved");
      addToast({ title: "Order Approved", description: `${order.id} approved.`, variant: "success" });
    } else if (order.status === "Approved") {
      const shpId = `SHP-2026-${String(shipments.length + 1).padStart(4, "0")}`;
      const veh = vehicles[0];
      const drv = drivers[0];
      const today = "2026-12-30";
      const freight = Math.round(order.totalAmount * 0.75);
      const tax = Math.round(freight * 0.18);
      addShipment({
        id: shpId,
        customerId: order.customerId,
        customerName: order.partyName,
        bookingDate: today,
        origin: order.origin,
        destination: order.destination,
        pickupAddress: `${order.origin} Logistics Hub`,
        deliveryAddress: `${order.destination} Freight Terminal`,
        shipmentType: "FTL",
        cargoDescription: `Generated from ${order.orderType} ${order.id}`,
        weightKg: order.itemsCount * 250,
        volumeCbm: 16,
        packages: order.itemsCount,
        transportMode: "Road",
        vehicleId: veh?.id ?? "VEH-001",
        vehicleReg: veh?.registrationNumber ?? "MH-04-AA-1000",
        driverId: drv?.id ?? "DRV-001",
        driverName: drv?.fullName ?? "Rajesh Sharma",
        expectedPickup: today,
        expectedDelivery: order.expectedDate,
        actualDelivery: null,
        freightCharges: freight,
        additionalCharges: 1500,
        insurance: 800,
        tax,
        totalAmount: freight + 1500 + 800 + tax,
        paymentStatus: "Unpaid",
        status: "Booked",
        documents: [{ id: `DOC-${Date.now()}`, name: `LR (${shpId})`, type: "LR", date: today }],
        history: [
          {
            id: `HIST-${Date.now()}`,
            timestamp: `${today}T10:30:00`,
            status: "Booked",
            location: order.origin,
            note: `Shipment auto-created from Order ${order.id}.`,
            updatedBy: "Operations Desk",
          },
        ],
      });
      updateOrderStatus(order.id, "Shipment Created", shpId);
      addToast({
        title: "Shipment Created",
        description: `${shpId} created from ${order.id}.`,
        variant: "success",
      });
    } else if (order.status === "Shipment Created") {
      updateOrderStatus(order.id, "Completed");
      addToast({ title: "Order Completed", description: `${order.id} marked Completed.`, variant: "success" });
    }
  };

  const columns: ColumnDef<Order, unknown>[] = [
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "orderType",
      header: "Type",
      cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.orderType}</span>,
    },
    {
      accessorKey: "partyName",
      header: "Customer / Party",
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[#172B4D] max-w-[180px] truncate block">
          {row.original.partyName}
        </span>
      ),
    },
    {
      accessorKey: "origin",
      header: "Corridor",
      cell: ({ row }) => (
        <span className="text-xs text-[#4B5563]">
          {row.original.origin} → {row.original.destination}
        </span>
      ),
    },
    {
      accessorKey: "orderDate",
      header: "Order Date",
      cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.orderDate)}</span>,
    },
    {
      accessorKey: "totalAmount",
      header: "Value",
      cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.totalAmount)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge>{row.original.status}</Badge>,
    },
    {
      accessorKey: "linkedShipmentId",
      header: "Shipment",
      cell: ({ row }) =>
        row.original.linkedShipmentId ? (
          <Link
            href={`/erp/shipments/${row.original.linkedShipmentId}`}
            className="font-mono text-xs text-[#2563EB] hover:underline"
          >
            {row.original.linkedShipmentId}
          </Link>
        ) : (
          <span className="text-xs text-[#9CA3AF]">—</span>
        ),
    },
    {
      id: "actions",
      header: "Workflow",
      enableSorting: false,
      cell: ({ row }) => {
        const o = row.original;
        const nextLabel =
          o.status === "Draft"
            ? "Submit"
            : o.status === "Submitted"
              ? "Approve"
              : o.status === "Approved"
                ? "Create Shipment"
                : o.status === "Shipment Created"
                  ? "Complete"
                  : null;
        return (
          <div className="flex items-center gap-1.5">
            {nextLabel && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleAdvanceWorkflow(o)}
              >
                {nextLabel}
              </Button>
            )}
            <button
              type="button"
              onClick={() => setDeleteTarget(o)}
              className="p-1 text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
              title="Delete Order"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      },
    },
  ];

  const statuses: OrderStatus[] = [
    "Draft",
    "Submitted",
    "Approved",
    "Shipment Created",
    "Completed",
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Order Management"
        description="Sales, Transport, Delivery, and Purchase orders with approval and shipment conversion."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Orders" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Create Order
          </Button>
        }
      />

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search Order ID, party, corridor..."
        exportFilename="logiflow-orders"
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
            >
              <option value="ALL">All Order Types</option>
              <option value="Sales Order">Sales Order</option>
              <option value="Transport Order">Transport Order</option>
              <option value="Delivery Order">Delivery Order</option>
              <option value="Purchase Order">Purchase Order</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
            >
              <option value="ALL">All Statuses</option>
              {statuses.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Order"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="order-form">Create Order</Button>
          </>
        }
      >
        <form id="order-form" onSubmit={handleSubmit(onCreateOrder)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Order Type" required>
            <Select {...register("orderType")}>
              <option value="Sales Order">Sales Order</option>
              <option value="Transport Order">Transport Order</option>
              <option value="Delivery Order">Delivery Order</option>
              <option value="Purchase Order">Purchase Order</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Customer / Party" required error={errors.customerId?.message}>
            <Select {...register("customerId")}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Origin" required error={errors.origin?.message}>
            <Input {...register("origin")} />
          </FieldWrapper>
          <FieldWrapper label="Destination" required error={errors.destination?.message}>
            <Input {...register("destination")} />
          </FieldWrapper>
          <FieldWrapper label="Expected Date" required>
            <Input type="date" {...register("expectedDate")} />
          </FieldWrapper>
          <FieldWrapper label="Items Count" required>
            <Input type="number" {...register("itemsCount")} />
          </FieldWrapper>
          <FieldWrapper label="Order Value (INR)" required className="sm:col-span-2">
            <Input type="number" {...register("totalAmount")} />
          </FieldWrapper>
          <FieldWrapper label="Notes" className="sm:col-span-2">
            <Textarea rows={2} {...register("notes")} />
          </FieldWrapper>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteOrder(deleteTarget.id);
            addToast({ title: "Order Deleted", description: `${deleteTarget.id} removed.`, variant: "warning" });
          }
        }}
        title="Delete Order"
        description={`Delete order ${deleteTarget?.id}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
