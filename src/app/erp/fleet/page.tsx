"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Wrench, Fuel, Edit2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/FormFields";
import { daysUntil, formatDate, formatINR, formatNumber } from "@/lib/utils";
import type { Vehicle, VehicleCategory, VehicleStatus } from "@/types/erp";

const vehicleSchema = z.object({
  registrationNumber: z.string().min(5, "Registration number required"),
  category: z.enum([
    "Heavy Trucks",
    "Light Commercial Vehicles",
    "Trailers",
    "Refrigerated Vehicles",
    "Container Trucks",
    "Delivery Vans",
  ]),
  manufacturer: z.string().min(2),
  model: z.string().min(2),
  year: z.coerce.number().min(2010).max(2027),
  capacityTons: z.coerce.number().min(0.5),
  fuelType: z.enum(["Diesel", "CNG", "Electric"]),
  mileageKm: z.coerce.number().min(0),
  assignedDriverId: z.string().optional(),
  insuranceExpiry: z.string().min(1),
  fitnessExpiry: z.string().min(1),
  pollutionExpiry: z.string().min(1),
  status: z.enum(["Available", "Assigned", "In Transit", "Maintenance", "Inactive"]),
});

type VehicleFormValues = z.infer<typeof vehicleSchema>;

export default function FleetPage() {
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const addVehicle = useErpStore((s) => s.addVehicle);
  const updateVehicle = useErpStore((s) => s.updateVehicle);
  const addVehicleMaintenance = useErpStore((s) => s.addVehicleMaintenance);
  const addVehicleFuelLog = useErpStore((s) => s.addVehicleFuelLog);
  const addToast = useErpStore((s) => s.addToast);

  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [maintTarget, setMaintTarget] = useState<Vehicle | null>(null);
  const [fuelTarget, setFuelTarget] = useState<Vehicle | null>(null);

  const [maintType, setMaintType] = useState("Preventive Service");
  const [maintCost, setMaintCost] = useState("12500");
  const [maintNotes, setMaintNotes] = useState("");
  const [fuelLiters, setFuelLiters] = useState("180");
  const [fuelCost, setFuelCost] = useState("16800");
  const [fuelOdo, setFuelOdo] = useState("120000");

  const { register, handleSubmit, reset, formState: { errors } } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema) as never,
  });

  const stats = useMemo(() => {
    const expiring = vehicles.filter((v) => {
      const i = daysUntil(v.insuranceExpiry);
      const f = daysUntil(v.fitnessExpiry);
      return (i !== null && i <= 30) || (f !== null && f <= 30);
    }).length;
    return {
      total: vehicles.length,
      available: vehicles.filter((v) => v.status === "Available").length,
      inTransit: vehicles.filter((v) => v.status === "In Transit" || v.status === "Assigned").length,
      maintenance: vehicles.filter((v) => v.status === "Maintenance").length,
      expiring,
    };
  }, [vehicles]);

  const filtered = useMemo(() => {
    return vehicles.filter((v) => {
      if (categoryFilter !== "ALL" && v.category !== categoryFilter) return false;
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      return true;
    });
  }, [vehicles, categoryFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    reset({
      registrationNumber: "MH-04-SX-4090",
      category: "Heavy Trucks",
      manufacturer: "Tata Motors",
      model: "Prima 5530.S",
      year: 2025,
      capacityTons: 25,
      fuelType: "Diesel",
      mileageKm: 42000,
      assignedDriverId: "",
      insuranceExpiry: "2027-08-15",
      fitnessExpiry: "2027-09-20",
      pollutionExpiry: "2027-05-10",
      status: "Available",
    });
    setModalOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditing(v);
    reset({
      registrationNumber: v.registrationNumber,
      category: v.category,
      manufacturer: v.manufacturer,
      model: v.model,
      year: v.year,
      capacityTons: v.capacityTons,
      fuelType: v.fuelType,
      mileageKm: v.mileageKm,
      assignedDriverId: v.assignedDriverId ?? "",
      insuranceExpiry: v.insuranceExpiry,
      fitnessExpiry: v.fitnessExpiry,
      pollutionExpiry: v.pollutionExpiry,
      status: v.status,
    });
    setModalOpen(true);
  };

  const onSubmit = (values: VehicleFormValues) => {
    const drv = drivers.find((d) => d.id === values.assignedDriverId);
    if (editing) {
      updateVehicle(editing.id, {
        ...values,
        assignedDriverId: drv ? drv.id : null,
        assignedDriverName: drv ? drv.fullName : null,
      });
      addToast({ title: "Vehicle Updated", description: values.registrationNumber, variant: "success" });
    } else {
      const id = `VEH-${String(vehicles.length + 1).padStart(3, "0")}`;
      addVehicle({
        id,
        registrationNumber: values.registrationNumber,
        category: values.category as VehicleCategory,
        manufacturer: values.manufacturer,
        model: values.model,
        year: values.year,
        capacityTons: values.capacityTons,
        fuelType: values.fuelType,
        mileageKm: values.mileageKm,
        assignedDriverId: drv ? drv.id : null,
        assignedDriverName: drv ? drv.fullName : null,
        insuranceExpiry: values.insuranceExpiry,
        fitnessExpiry: values.fitnessExpiry,
        pollutionExpiry: values.pollutionExpiry,
        lastServiceDate: "2026-11-15",
        nextServiceDate: "2027-02-15",
        status: values.status as VehicleStatus,
        maintenanceHistory: [],
        fuelLogs: [],
      });
      addToast({ title: "Vehicle Added", description: values.registrationNumber, variant: "success" });
    }
    setModalOpen(false);
  };

  const columns: ColumnDef<Vehicle, unknown>[] = [
    {
      accessorKey: "registrationNumber",
      header: "Reg. Number",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-[#172B4D]">
          {row.original.registrationNumber}
        </span>
      ),
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.category}</span>,
    },
    {
      accessorKey: "model",
      header: "Make & Model",
      cell: ({ row }) => (
        <span className="text-xs">
          {row.original.manufacturer} {row.original.model} ({row.original.year})
        </span>
      ),
    },
    {
      accessorKey: "assignedDriverName",
      header: "Assigned Driver",
      cell: ({ row }) => (
        <span className="text-xs text-[#4B5563]">
          {row.original.assignedDriverName ?? "Unassigned"}
        </span>
      ),
    },
    {
      accessorKey: "mileageKm",
      header: "Odometer",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums">{formatNumber(row.original.mileageKm)} km</span>
      ),
    },
    {
      accessorKey: "insuranceExpiry",
      header: "Insurance Expiry",
      cell: ({ row }) => {
        const d = daysUntil(row.original.insuranceExpiry);
        return (
          <span
            className={`text-xs tabular-nums ${
              d !== null && d <= 30 ? "text-[#991B1B] font-semibold" : "text-[#4B5563]"
            }`}
          >
            {formatDate(row.original.insuranceExpiry)}
          </span>
        );
      },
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
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => openEdit(row.original)}
            className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
            title="Edit Vehicle"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMaintTarget(row.original)}
            className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
            title="Maintenance History"
          >
            <Wrench className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setFuelTarget(row.original);
              setFuelOdo(String(row.original.mileageKm + 450));
            }}
            className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
            title="Fuel Logs"
          >
            <Fuel className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fleet Management"
        description="Commercial fleet registry, driver assignments, compliance expiry alerts, service & fuel logs."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Fleet Management" }]}
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Vehicle
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <KpiCard label="Total Fleet" value={stats.total} />
        <KpiCard label="Available" value={stats.available} tone="success" />
        <KpiCard label="Deployed / Transit" value={stats.inTransit} tone="info" />
        <KpiCard label="In Maintenance" value={stats.maintenance} tone="warning" />
        <KpiCard label="Doc Expiry Alerts" value={stats.expiring} tone="danger" subtext="Within 30 days" />
      </div>

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search registration, model, driver..."
        exportFilename="logiflow-fleet"
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
            >
              <option value="ALL">All Categories</option>
              <option value="Heavy Trucks">Heavy Trucks</option>
              <option value="Light Commercial Vehicles">Light Commercial Vehicles</option>
              <option value="Trailers">Trailers</option>
              <option value="Refrigerated Vehicles">Refrigerated Vehicles</option>
              <option value="Container Trucks">Container Trucks</option>
              <option value="Delivery Vans">Delivery Vans</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Assigned">Assigned</option>
              <option value="In Transit">In Transit</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        }
      />

      {/* Add / Edit Vehicle Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.registrationNumber}` : "Add Commercial Vehicle"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="vehicle-form">Save Vehicle</Button>
          </>
        }
      >
        <form id="vehicle-form" onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Registration Number" required error={errors.registrationNumber?.message}>
            <Input {...register("registrationNumber")} />
          </FieldWrapper>
          <FieldWrapper label="Category" required>
            <Select {...register("category")}>
              <option value="Heavy Trucks">Heavy Trucks</option>
              <option value="Light Commercial Vehicles">Light Commercial Vehicles</option>
              <option value="Trailers">Trailers</option>
              <option value="Refrigerated Vehicles">Refrigerated Vehicles</option>
              <option value="Container Trucks">Container Trucks</option>
              <option value="Delivery Vans">Delivery Vans</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Manufacturer" required>
            <Input {...register("manufacturer")} />
          </FieldWrapper>
          <FieldWrapper label="Model" required>
            <Input {...register("model")} />
          </FieldWrapper>
          <FieldWrapper label="Year" required>
            <Input type="number" {...register("year")} />
          </FieldWrapper>
          <FieldWrapper label="Capacity (Tons)" required>
            <Input type="number" step="0.5" {...register("capacityTons")} />
          </FieldWrapper>
          <FieldWrapper label="Fuel Type" required>
            <Select {...register("fuelType")}>
              <option value="Diesel">Diesel</option>
              <option value="CNG">CNG</option>
              <option value="Electric">Electric</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Current Mileage (km)" required>
            <Input type="number" {...register("mileageKm")} />
          </FieldWrapper>
          <FieldWrapper label="Assigned Driver">
            <Select {...register("assignedDriverId")}>
              <option value="">Unassigned</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>{d.fullName} ({d.id})</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Vehicle Status" required>
            <Select {...register("status")}>
              <option value="Available">Available</option>
              <option value="Assigned">Assigned</option>
              <option value="In Transit">In Transit</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Insurance Expiry" required>
            <Input type="date" {...register("insuranceExpiry")} />
          </FieldWrapper>
          <FieldWrapper label="Fitness Certificate Expiry" required>
            <Input type="date" {...register("fitnessExpiry")} />
          </FieldWrapper>
          <FieldWrapper label="Pollution Certificate Expiry" required>
            <Input type="date" {...register("pollutionExpiry")} />
          </FieldWrapper>
        </form>
      </Modal>

      {/* Maintenance Modal */}
      <Modal
        open={Boolean(maintTarget)}
        onClose={() => setMaintTarget(null)}
        title={`Maintenance Log — ${maintTarget?.registrationNumber ?? ""}`}
        size="md"
      >
        {maintTarget && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addVehicleMaintenance(maintTarget.id, {
                  date: "2026-12-30",
                  type: maintType,
                  cost: Number(maintCost) || 0,
                  notes: maintNotes || "Workshop service logged.",
                });
                addToast({ title: "Service Logged", description: maintTarget.registrationNumber, variant: "success" });
                setMaintTarget(null);
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded"
            >
              <FieldWrapper label="Service Type">
                <Input value={maintType} onChange={(e) => setMaintType(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Cost (INR)">
                <Input type="number" value={maintCost} onChange={(e) => setMaintCost(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Notes" className="sm:col-span-2">
                <Textarea rows={2} value={maintNotes} onChange={(e) => setMaintNotes(e.target.value)} />
              </FieldWrapper>
              <div className="sm:col-span-2 flex justify-end">
                <Button variant="primary" size="sm" type="submit">Add Maintenance Record</Button>
              </div>
            </form>
            <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded">
              {maintTarget.maintenanceHistory.map((m) => (
                <div key={m.id} className="p-3 text-xs flex justify-between">
                  <div>
                    <div className="font-semibold text-[#172B4D]">{m.type}</div>
                    <div className="text-[#6B7280]">{m.notes}</div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-medium">{formatINR(m.cost)}</div>
                    <div className="text-[#6B7280]">{formatDate(m.date)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Fuel Log Modal */}
      <Modal
        open={Boolean(fuelTarget)}
        onClose={() => setFuelTarget(null)}
        title={`Fuel Management — ${fuelTarget?.registrationNumber ?? ""}`}
        size="md"
      >
        {fuelTarget && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addVehicleFuelLog(fuelTarget.id, {
                  date: "2026-12-30",
                  liters: Number(fuelLiters) || 0,
                  cost: Number(fuelCost) || 0,
                  odometer: Number(fuelOdo) || fuelTarget.mileageKm,
                });
                addToast({ title: "Fuel Log Recorded", description: fuelTarget.registrationNumber, variant: "success" });
                setFuelTarget(null);
              }}
              className="grid grid-cols-3 gap-2.5 p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded"
            >
              <FieldWrapper label="Liters">
                <Input type="number" value={fuelLiters} onChange={(e) => setFuelLiters(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Cost (INR)">
                <Input type="number" value={fuelCost} onChange={(e) => setFuelCost(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Odometer (km)">
                <Input type="number" value={fuelOdo} onChange={(e) => setFuelOdo(e.target.value)} required />
              </FieldWrapper>
              <div className="col-span-3 flex justify-end">
                <Button variant="primary" size="sm" type="submit">Log Fuel Refill</Button>
              </div>
            </form>
            <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded">
              {fuelTarget.fuelLogs.map((f) => (
                <div key={f.id} className="p-3 text-xs flex justify-between tabular-nums">
                  <span>{formatDate(f.date)} · {f.liters} L</span>
                  <span>Odo: {formatNumber(f.odometer)} km · <strong>{formatINR(f.cost)}</strong></span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
