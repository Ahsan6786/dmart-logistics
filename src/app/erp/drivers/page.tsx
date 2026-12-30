"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Edit2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { daysUntil, formatDate, formatINR } from "@/lib/utils";
import type { Driver, DriverEmploymentStatus } from "@/types/erp";

const driverSchema = z.object({
  fullName: z.string().min(3),
  phone: z.string().min(8),
  email: z.string().email(),
  address: z.string().min(4),
  licenceNumber: z.string().min(6),
  licenceExpiry: z.string().min(1),
  assignedVehicleId: z.string().optional(),
  employmentStatus: z.enum(["Active", "On Trip", "On Leave", "Inactive"]),
  joiningDate: z.string().min(1),
  emergencyContact: z.string().min(8),
  salary: z.coerce.number().min(10000),
});

type DriverFormValues = z.infer<typeof driverSchema>;

export default function DriversPage() {
  const drivers = useErpStore((s) => s.drivers);
  const vehicles = useErpStore((s) => s.vehicles);
  const addDriver = useErpStore((s) => s.addDriver);
  const updateDriver = useErpStore((s) => s.updateDriver);
  const addToast = useErpStore((s) => s.addToast);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);

  const { register, handleSubmit, reset } = useForm<DriverFormValues>({
    resolver: zodResolver(driverSchema) as never,
  });

  const stats = useMemo(() => {
    const expiring = drivers.filter((d) => {
      const days = daysUntil(d.licenceExpiry);
      return days !== null && days <= 30;
    }).length;
    return {
      total: drivers.length,
      active: drivers.filter((d) => d.employmentStatus === "Active").length,
      onTrip: drivers.filter((d) => d.employmentStatus === "On Trip").length,
      onLeave: drivers.filter((d) => d.employmentStatus === "On Leave").length,
      expiring,
    };
  }, [drivers]);

  const filtered = useMemo(() => {
    return drivers.filter((d) =>
      statusFilter === "ALL" ? true : d.employmentStatus === statusFilter
    );
  }, [drivers, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    reset({
      fullName: "",
      phone: "+91 9820011223",
      email: "new.driver@logiflow.io",
      address: "Navi Mumbai, Maharashtra",
      licenceNumber: "MH-04-20200012345",
      licenceExpiry: "2028-06-30",
      assignedVehicleId: "",
      employmentStatus: "Active",
      joiningDate: "2026-12-30",
      emergencyContact: "+91 9820099887",
      salary: 32000,
    });
    setModalOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditing(d);
    reset({
      fullName: d.fullName,
      phone: d.phone,
      email: d.email,
      address: d.address,
      licenceNumber: d.licenceNumber,
      licenceExpiry: d.licenceExpiry,
      assignedVehicleId: d.assignedVehicleId ?? "",
      employmentStatus: d.employmentStatus,
      joiningDate: d.joiningDate,
      emergencyContact: d.emergencyContact,
      salary: d.salary,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: DriverFormValues) => {
    const veh = vehicles.find((v) => v.id === values.assignedVehicleId);
    if (editing) {
      updateDriver(editing.id, {
        ...values,
        assignedVehicleId: veh ? veh.id : null,
        assignedVehicleReg: veh ? veh.registrationNumber : null,
      });
      addToast({ title: "Driver Updated", description: values.fullName, variant: "success" });
    } else {
      const id = `DRV-${String(drivers.length + 1).padStart(3, "0")}`;
      addDriver({
        id,
        fullName: values.fullName,
        phone: values.phone,
        email: values.email,
        address: values.address,
        licenceNumber: values.licenceNumber,
        licenceExpiry: values.licenceExpiry,
        assignedVehicleId: veh ? veh.id : null,
        assignedVehicleReg: veh ? veh.registrationNumber : null,
        employmentStatus: values.employmentStatus as DriverEmploymentStatus,
        joiningDate: values.joiningDate,
        emergencyContact: values.emergencyContact,
        salary: values.salary,
        deliveriesCompleted: 0,
        onTimeRate: 100,
        rating: 4.8,
      });
      addToast({ title: "Driver Added", description: `${values.fullName} (${id})`, variant: "success" });
    }
    setModalOpen(false);
  };

  const columns: ColumnDef<Driver, unknown>[] = [
    {
      accessorKey: "id",
      header: "Driver ID",
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "fullName",
      header: "Full Name",
      cell: ({ row }) => <span className="text-xs font-medium text-[#172B4D]">{row.original.fullName}</span>,
    },
    {
      accessorKey: "phone",
      header: "Contact",
      cell: ({ row }) => <span className="text-xs tabular-nums text-[#4B5563]">{row.original.phone}</span>,
    },
    {
      accessorKey: "licenceNumber",
      header: "Licence No.",
      cell: ({ row }) => <span className="font-mono text-xs text-[#4B5563]">{row.original.licenceNumber}</span>,
    },
    {
      accessorKey: "licenceExpiry",
      header: "Licence Expiry",
      cell: ({ row }) => {
        const d = daysUntil(row.original.licenceExpiry);
        return (
          <span className={`text-xs tabular-nums ${d !== null && d <= 30 ? "text-[#991B1B] font-semibold" : "text-[#4B5563]"}`}>
            {formatDate(row.original.licenceExpiry)}
          </span>
        );
      },
    },
    {
      accessorKey: "assignedVehicleReg",
      header: "Assigned Vehicle",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[#4B5563]">
          {row.original.assignedVehicleReg ?? "Unassigned"}
        </span>
      ),
    },
    {
      accessorKey: "onTimeRate",
      header: "On-Time / Deliveries",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums">
          {row.original.onTimeRate}% ({row.original.deliveriesCompleted})
        </span>
      ),
    },
    {
      accessorKey: "salary",
      header: "Monthly Salary",
      cell: ({ row }) => <span className="text-xs tabular-nums">{formatINR(row.original.salary)}</span>,
    },
    {
      accessorKey: "employmentStatus",
      header: "Status",
      cell: ({ row }) => <Badge>{row.original.employmentStatus}</Badge>,
    },
    {
      id: "actions",
      header: "Edit",
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => openEdit(row.original)}
          className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Driver Management"
        description="Driver roster, licence compliance alerts, vehicle assignments, and on-time delivery performance."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Drivers" }]}
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Driver
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiCard label="Total Drivers" value={stats.total} />
        <KpiCard label="Available" value={stats.active} tone="success" />
        <KpiCard label="On Trip" value={stats.onTrip} tone="info" />
        <KpiCard label="On Leave" value={stats.onLeave} tone="warning" />
        <KpiCard label="Licence Alerts" value={stats.expiring} tone="danger" subtext="Expiring / Expired" />
      </div>

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search driver name, ID, licence, vehicle..."
        exportFilename="logiflow-drivers"
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="On Trip">On Trip</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Driver ${editing.id}` : "Add New Driver"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="driver-form">Save Driver</Button>
          </>
        }
      >
        <form id="driver-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Full Name" required>
            <Input {...register("fullName")} />
          </FieldWrapper>
          <FieldWrapper label="Phone" required>
            <Input {...register("phone")} />
          </FieldWrapper>
          <FieldWrapper label="Email" required>
            <Input type="email" {...register("email")} />
          </FieldWrapper>
          <FieldWrapper label="Address" required>
            <Input {...register("address")} />
          </FieldWrapper>
          <FieldWrapper label="Driving Licence Number" required>
            <Input {...register("licenceNumber")} />
          </FieldWrapper>
          <FieldWrapper label="Licence Expiry" required>
            <Input type="date" {...register("licenceExpiry")} />
          </FieldWrapper>
          <FieldWrapper label="Assigned Vehicle">
            <Select {...register("assignedVehicleId")}>
              <option value="">Unassigned</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.registrationNumber} ({v.category})</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Employment Status" required>
            <Select {...register("employmentStatus")}>
              <option value="Active">Active</option>
              <option value="On Trip">On Trip</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Joining Date" required>
            <Input type="date" {...register("joiningDate")} />
          </FieldWrapper>
          <FieldWrapper label="Emergency Contact" required>
            <Input {...register("emergencyContact")} />
          </FieldWrapper>
          <FieldWrapper label="Monthly Salary (INR)" required>
            <Input type="number" {...register("salary")} />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
