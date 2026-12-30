"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Eye, Edit2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { Shipment, ShipmentStatus, ShipmentType, TransportMode } from "@/types/erp";

const shipmentSchema = z.object({
  customerId: z.string().min(1, "Customer is required"),
  origin: z.string().min(2, "Origin city is required"),
  destination: z.string().min(2, "Destination city is required"),
  pickupAddress: z.string().min(4, "Pickup address is required"),
  deliveryAddress: z.string().min(4, "Delivery address is required"),
  shipmentType: z.enum(["FTL", "LTL", "Express", "Cold Chain", "Container", "Air Freight"]),
  transportMode: z.enum(["Road", "Rail", "Air", "Multimodal"]),
  cargoDescription: z.string().min(3, "Cargo description is required"),
  weightKg: z.coerce.number().min(1, "Weight must be > 0"),
  volumeCbm: z.coerce.number().min(0.1, "Volume must be > 0"),
  packages: z.coerce.number().min(1, "Packages must be >= 1"),
  vehicleId: z.string().min(1, "Vehicle is required"),
  driverId: z.string().min(1, "Driver is required"),
  expectedPickup: z.string().min(1, "Expected pickup date required"),
  expectedDelivery: z.string().min(1, "Expected delivery date required"),
  freightCharges: z.coerce.number().min(0),
  additionalCharges: z.coerce.number().min(0),
  insurance: z.coerce.number().min(0),
  status: z.enum([
    "Booked",
    "Confirmed",
    "Picked Up",
    "In Transit",
    "At Warehouse",
    "Out for Delivery",
    "Delivered",
    "Delayed",
    "Cancelled",
  ]),
  paymentStatus: z.enum(["Unpaid", "Partially Paid", "Paid"]),
});

type ShipmentFormValues = z.infer<typeof shipmentSchema>;

const STATUS_OPTIONS: ShipmentStatus[] = [
  "Booked",
  "Confirmed",
  "Picked Up",
  "In Transit",
  "At Warehouse",
  "Out for Delivery",
  "Delivered",
  "Delayed",
  "Cancelled",
];

export default function ShipmentsPage() {
  const router = useRouter();
  const shipments = useErpStore((s) => s.shipments);
  const customers = useErpStore((s) => s.customers);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const addShipment = useErpStore((s) => s.addShipment);
  const updateShipment = useErpStore((s) => s.updateShipment);
  const deleteShipment = useErpStore((s) => s.deleteShipment);
  const addToast = useErpStore((s) => s.addToast);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Shipment | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentSchema) as never,
    defaultValues: {
      customerId: customers[0]?.id ?? "",
      origin: "Mumbai",
      destination: "Delhi NCR",
      pickupAddress: "JNPT Logistics Park, Navi Mumbai",
      deliveryAddress: "IMT Manesar Freight Hub, Gurugram",
      shipmentType: "FTL",
      transportMode: "Road",
      cargoDescription: "Industrial Freight Consignment",
      weightKg: 4500,
      volumeCbm: 18,
      packages: 40,
      vehicleId: vehicles[0]?.id ?? "",
      driverId: drivers[0]?.id ?? "",
      expectedPickup: "2026-12-30",
      expectedDelivery: "2027-01-03",
      freightCharges: 45000,
      additionalCharges: 2500,
      insurance: 900,
      status: "Booked",
      paymentStatus: "Unpaid",
    },
  });

  const wFreight = Number(watch("freightCharges") || 0);
  const wAdd = Number(watch("additionalCharges") || 0);
  const wIns = Number(watch("insurance") || 0);
  const calcTax = Math.round((wFreight + wAdd + wIns) * 0.18);
  const calcTotal = wFreight + wAdd + wIns + calcTax;

  const openCreate = () => {
    setEditing(null);
    reset({
      customerId: customers[0]?.id ?? "",
      origin: "Mumbai",
      destination: "Delhi NCR",
      pickupAddress: "JNPT Logistics Park, Navi Mumbai",
      deliveryAddress: "IMT Manesar Freight Hub, Gurugram",
      shipmentType: "FTL",
      transportMode: "Road",
      cargoDescription: "Industrial Freight Consignment",
      weightKg: 4500,
      volumeCbm: 18,
      packages: 40,
      vehicleId: vehicles[0]?.id ?? "",
      driverId: drivers[0]?.id ?? "",
      expectedPickup: "2026-12-30",
      expectedDelivery: "2027-01-03",
      freightCharges: 45000,
      additionalCharges: 2500,
      insurance: 900,
      status: "Booked",
      paymentStatus: "Unpaid",
    });
    setModalOpen(true);
  };

  const openEdit = (sh: Shipment) => {
    setEditing(sh);
    reset({
      customerId: sh.customerId,
      origin: sh.origin,
      destination: sh.destination,
      pickupAddress: sh.pickupAddress,
      deliveryAddress: sh.deliveryAddress,
      shipmentType: sh.shipmentType,
      transportMode: sh.transportMode,
      cargoDescription: sh.cargoDescription,
      weightKg: sh.weightKg,
      volumeCbm: sh.volumeCbm,
      packages: sh.packages,
      vehicleId: sh.vehicleId,
      driverId: sh.driverId,
      expectedPickup: sh.expectedPickup,
      expectedDelivery: sh.expectedDelivery,
      freightCharges: sh.freightCharges,
      additionalCharges: sh.additionalCharges,
      insurance: sh.insurance,
      status: sh.status,
      paymentStatus: sh.paymentStatus,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: ShipmentFormValues) => {
    const cust = customers.find((c) => c.id === values.customerId);
    const veh = vehicles.find((v) => v.id === values.vehicleId);
    const drv = drivers.find((d) => d.id === values.driverId);
    const subtotal = values.freightCharges + values.additionalCharges + values.insurance;
    const tax = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + tax;

    if (editing) {
      updateShipment(editing.id, {
        ...values,
        customerName: cust?.name ?? editing.customerName,
        vehicleReg: veh?.registrationNumber ?? editing.vehicleReg,
        driverName: drv?.fullName ?? editing.driverName,
        tax,
        totalAmount,
      });
      addToast({ title: "Shipment Updated", description: `${editing.id} saved.`, variant: "success" });
    } else {
      const nextNum = shipments.length + 1;
      const id = `SHP-2026-${String(nextNum).padStart(4, "0")}`;
      const today = "2026-12-30";
      const newShipment: Shipment = {
        id,
        customerId: values.customerId,
        customerName: cust?.name ?? "Enterprise Client",
        bookingDate: today,
        origin: values.origin,
        destination: values.destination,
        pickupAddress: values.pickupAddress,
        deliveryAddress: values.deliveryAddress,
        shipmentType: values.shipmentType as ShipmentType,
        cargoDescription: values.cargoDescription,
        weightKg: values.weightKg,
        volumeCbm: values.volumeCbm,
        packages: values.packages,
        transportMode: values.transportMode as TransportMode,
        vehicleId: values.vehicleId,
        vehicleReg: veh?.registrationNumber ?? "UNASSIGNED",
        driverId: values.driverId,
        driverName: drv?.fullName ?? "UNASSIGNED",
        expectedPickup: values.expectedPickup,
        expectedDelivery: values.expectedDelivery,
        actualDelivery: values.status === "Delivered" ? today : null,
        freightCharges: values.freightCharges,
        additionalCharges: values.additionalCharges,
        insurance: values.insurance,
        tax,
        totalAmount,
        paymentStatus: values.paymentStatus,
        status: values.status,
        documents: [
          { id: `SDOC-${Date.now()}`, name: `Lorry Receipt (${id})`, type: "LR / Consignment Note", date: today },
        ],
        history: [
          {
            id: `SHIST-${Date.now()}`,
            timestamp: `${today}T10:00:00`,
            status: values.status,
            location: values.origin,
            note: "Shipment created in LogiFlow ERP.",
            updatedBy: "Operations Desk",
          },
        ],
      };
      addShipment(newShipment);
      addToast({ title: "Shipment Created", description: `${id} booked successfully.`, variant: "success" });
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    return shipments.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (modeFilter !== "ALL" && s.transportMode !== modeFilter) return false;
      if (typeFilter !== "ALL" && s.shipmentType !== typeFilter) return false;
      return true;
    });
  }, [shipments, statusFilter, modeFilter, typeFilter]);

  const columns: ColumnDef<Shipment, unknown>[] = [
    {
      accessorKey: "id",
      header: "Shipment ID",
      cell: ({ row }) => (
        <Link
          href={`/erp/shipments/${row.original.id}`}
          className="font-mono text-xs font-medium text-[#2563EB] hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: "customerName",
      header: "Customer",
      cell: ({ row }) => (
        <span className="font-medium text-[#172B4D] max-w-[180px] truncate block">
          {row.original.customerName}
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
      accessorKey: "shipmentType",
      header: "Type / Mode",
      cell: ({ row }) => (
        <span className="text-xs text-[#4B5563]">
          {row.original.shipmentType} · {row.original.transportMode}
        </span>
      ),
    },
    {
      accessorKey: "vehicleReg",
      header: "Vehicle",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[#4B5563]">{row.original.vehicleReg}</span>
      ),
    },
    {
      accessorKey: "expectedDelivery",
      header: "Expected Delivery",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums text-[#4B5563]">
          {formatDate(row.original.expectedDelivery)}
        </span>
      ),
    },
    {
      accessorKey: "totalAmount",
      header: "Total (INR)",
      cell: ({ row }) => (
        <span className="text-xs font-medium tabular-nums">
          {formatINR(row.original.totalAmount)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge>{row.original.status}</Badge>,
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Link
            href={`/erp/shipments/${row.original.id}`}
            className="p-1 text-[#4B5563] hover:text-[#2563EB]"
            title="View Profile"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => openEdit(row.original)}
            className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
            title="Edit"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row.original)}
            className="p-1 text-[#4B5563] hover:text-[#DC2626] cursor-pointer"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shipment Management"
        description="Manage FTL, LTL, Express, and Cold Chain consignments across all Indian freight corridors."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Shipments" }]}
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Create Shipment
          </Button>
        }
      />

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search Shipment ID, customer, origin, destination..."
        exportFilename="logiflow-shipments"
        onRowClick={(row) => router.push(`/erp/shipments/${(row as unknown as Shipment).id}`)}
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#172B4D]"
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#172B4D]"
            >
              <option value="ALL">All Modes</option>
              <option value="Road">Road</option>
              <option value="Rail">Rail</option>
              <option value="Air">Air</option>
              <option value="Multimodal">Multimodal</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#172B4D]"
            >
              <option value="ALL">All Types</option>
              <option value="FTL">FTL</option>
              <option value="LTL">LTL</option>
              <option value="Express">Express</option>
              <option value="Cold Chain">Cold Chain</option>
              <option value="Container">Container</option>
              <option value="Air Freight">Air Freight</option>
            </select>
          </div>
        }
      />

      {/* Create / Edit Shipment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Shipment ${editing.id}` : "Create New Shipment"}
        subtitle="Freight charges automatically calculate 18% GST."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="shipment-form">
              {editing ? "Save Changes" : "Book Shipment"}
            </Button>
          </>
        }
      >
        <form
          id="shipment-form"
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
        >
          <FieldWrapper label="Customer" required error={errors.customerId?.message} className="sm:col-span-2">
            <Select {...register("customerId")}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Origin City" required error={errors.origin?.message}>
            <Input {...register("origin")} />
          </FieldWrapper>
          <FieldWrapper label="Destination City" required error={errors.destination?.message}>
            <Input {...register("destination")} />
          </FieldWrapper>

          <FieldWrapper label="Pickup Address" required error={errors.pickupAddress?.message}>
            <Input {...register("pickupAddress")} />
          </FieldWrapper>
          <FieldWrapper label="Delivery Address" required error={errors.deliveryAddress?.message}>
            <Input {...register("deliveryAddress")} />
          </FieldWrapper>

          <FieldWrapper label="Shipment Type" required>
            <Select {...register("shipmentType")}>
              <option value="FTL">FTL</option>
              <option value="LTL">LTL</option>
              <option value="Express">Express</option>
              <option value="Cold Chain">Cold Chain</option>
              <option value="Container">Container</option>
              <option value="Air Freight">Air Freight</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Transport Mode" required>
            <Select {...register("transportMode")}>
              <option value="Road">Road</option>
              <option value="Rail">Rail</option>
              <option value="Air">Air</option>
              <option value="Multimodal">Multimodal</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Cargo Description" required error={errors.cargoDescription?.message} className="sm:col-span-2">
            <Textarea rows={2} {...register("cargoDescription")} />
          </FieldWrapper>

          <div className="grid grid-cols-3 gap-2 sm:col-span-2">
            <FieldWrapper label="Weight (kg)" required error={errors.weightKg?.message}>
              <Input type="number" {...register("weightKg")} />
            </FieldWrapper>
            <FieldWrapper label="Volume (CBM)" required error={errors.volumeCbm?.message}>
              <Input type="number" step="0.1" {...register("volumeCbm")} />
            </FieldWrapper>
            <FieldWrapper label="Packages" required error={errors.packages?.message}>
              <Input type="number" {...register("packages")} />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Assigned Vehicle" required>
            <Select {...register("vehicleId")}>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.category} ({v.status})
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Assigned Driver" required>
            <Select {...register("driverId")}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} ({d.employmentStatus})
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Expected Pickup" required>
            <Input type="date" {...register("expectedPickup")} />
          </FieldWrapper>
          <FieldWrapper label="Expected Delivery" required>
            <Input type="date" {...register("expectedDelivery")} />
          </FieldWrapper>

          <FieldWrapper label="Freight Charges (INR)" required>
            <Input type="number" {...register("freightCharges")} />
          </FieldWrapper>
          <FieldWrapper label="Additional Charges (INR)">
            <Input type="number" {...register("additionalCharges")} />
          </FieldWrapper>
          <FieldWrapper label="Insurance (INR)">
            <Input type="number" {...register("insurance")} />
          </FieldWrapper>

          <div className="p-2.5 bg-[#F7F8FA] border border-[#E5E7EB] rounded text-xs flex flex-col justify-center">
            <div className="flex justify-between text-[#6B7280]">
              <span>GST (18%):</span>
              <span className="tabular-nums">{formatINR(calcTax)}</span>
            </div>
            <div className="flex justify-between font-semibold text-[#172B4D] mt-1">
              <span>Total Amount:</span>
              <span className="tabular-nums">{formatINR(calcTotal)}</span>
            </div>
          </div>

          <FieldWrapper label="Shipment Status" required>
            <Select {...register("status")}>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Payment Status" required>
            <Select {...register("paymentStatus")}>
              <option value="Unpaid">Unpaid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Paid">Paid</option>
            </Select>
          </FieldWrapper>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteShipment(deleteTarget.id);
            addToast({
              title: "Shipment Deleted",
              description: `${deleteTarget.id} removed.`,
              variant: "warning",
            });
          }
        }}
        title="Delete Shipment"
        description={`Are you sure you want to delete shipment ${deleteTarget?.id}? This action cannot be undone.`}
        confirmLabel="Delete Shipment"
      />
    </div>
  );
}
