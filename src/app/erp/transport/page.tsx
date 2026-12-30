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
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import type { Trip, TripStatus } from "@/types/erp";

const TRIP_LIFECYCLE: TripStatus[] = [
  "Planned",
  "Assigned",
  "Dispatched",
  "In Transit",
  "Completed",
];

export default function TransportPage() {
  const trips = useErpStore((s) => s.trips);
  const shipments = useErpStore((s) => s.shipments);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const addTrip = useErpStore((s) => s.addTrip);
  const updateTripStatus = useErpStore((s) => s.updateTripStatus);
  const addToast = useErpStore((s) => s.addToast);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [shipmentId, setShipmentId] = useState(shipments[0]?.id ?? "");
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? "");
  const [origin, setOrigin] = useState("Mumbai");
  const [destination, setDestination] = useState("Pune");
  const [plannedDistanceKm, setPlannedDistanceKm] = useState("165");
  const [departureDate, setDepartureDate] = useState("2026-12-30");
  const [expectedArrival, setExpectedArrival] = useState("2026-12-31");
  const [fuelExpenses, setFuelExpenses] = useState("4500");
  const [tollExpenses, setTollExpenses] = useState("650");
  const [otherExpenses, setOtherExpenses] = useState("400");

  const stats = useMemo(() => {
    const totalExpenses = trips.reduce(
      (sum, t) => sum + t.fuelExpenses + t.tollExpenses + t.otherExpenses,
      0
    );
    return {
      total: trips.length,
      inTransit: trips.filter((t) => t.status === "In Transit" || t.status === "Dispatched").length,
      completed: trips.filter((t) => t.status === "Completed").length,
      totalExpenses,
    };
  }, [trips]);

  const filtered = useMemo(() => {
    return trips.filter((t) => (statusFilter === "ALL" ? true : t.status === statusFilter));
  }, [trips, statusFilter]);

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === vehicleId);
    const drv = drivers.find((d) => d.id === driverId);
    const id = `TRP-2026-${String(trips.length + 1).padStart(4, "0")}`;
    addTrip({
      id,
      shipmentIds: shipmentId ? [shipmentId] : [],
      vehicleId,
      vehicleReg: veh?.registrationNumber ?? "UNASSIGNED",
      driverId,
      driverName: drv?.fullName ?? "UNASSIGNED",
      origin,
      destination,
      plannedDistanceKm: Number(plannedDistanceKm) || 100,
      actualDistanceKm: 0,
      departureDate,
      expectedArrival,
      actualArrival: null,
      fuelExpenses: Number(fuelExpenses) || 0,
      tollExpenses: Number(tollExpenses) || 0,
      otherExpenses: Number(otherExpenses) || 0,
      status: "Planned",
    });
    addToast({ title: "Trip Planned", description: `${id} created.`, variant: "success" });
    setModalOpen(false);
  };

  const columns: ColumnDef<Trip, unknown>[] = [
    {
      accessorKey: "id",
      header: "Trip ID",
      cell: ({ row }) => <span className="font-mono text-xs font-medium">{row.original.id}</span>,
    },
    {
      accessorKey: "shipmentIds",
      header: "Shipment Ref",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[#2563EB]">
          {row.original.shipmentIds.join(", ") || "—"}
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
      accessorKey: "vehicleReg",
      header: "Vehicle / Driver",
      cell: ({ row }) => (
        <div className="text-xs">
          <div className="font-mono text-[#172B4D]">{row.original.vehicleReg}</div>
          <div className="text-[#6B7280]">{row.original.driverName}</div>
        </div>
      ),
    },
    {
      accessorKey: "plannedDistanceKm",
      header: "Distance",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums">
          {formatNumber(row.original.plannedDistanceKm)} km
        </span>
      ),
    },
    {
      accessorKey: "departureDate",
      header: "Departure",
      cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.departureDate)}</span>,
    },
    {
      id: "totalExp",
      header: "Trip Expenses",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums font-medium">
          {formatINR(
            row.original.fuelExpenses + row.original.tollExpenses + row.original.otherExpenses
          )}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <Badge>{row.original.status}</Badge>,
    },
    {
      id: "advance",
      header: "Dispatch Action",
      enableSorting: false,
      cell: ({ row }) => {
        const idx = TRIP_LIFECYCLE.indexOf(row.original.status);
        const next = idx >= 0 && idx < TRIP_LIFECYCLE.length - 1 ? TRIP_LIFECYCLE[idx + 1] : null;
        if (!next) return <span className="text-xs text-[#6B7280]">Closed</span>;
        return (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              updateTripStatus(row.original.id, next);
              addToast({ title: "Trip Updated", description: `${row.original.id} → ${next}`, variant: "info" });
            }}
          >
            Mark {next}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transport Management"
        description="Trip planning, vehicle & driver dispatch, loading schedules, and trip expense tracking."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Transport Management" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Create Trip
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Trips" value={stats.total} />
        <KpiCard label="Dispatched / In Transit" value={stats.inTransit} tone="info" />
        <KpiCard label="Completed Trips" value={stats.completed} tone="success" />
        <KpiCard label="Total Trip Expenses" value={formatINR(stats.totalExpenses)} />
      </div>

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search Trip ID, vehicle, driver, corridor..."
        exportFilename="logiflow-trips"
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
          >
            <option value="ALL">All Trip Statuses</option>
            {TRIP_LIFECYCLE.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Transport Trip"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="trip-form">Create Trip</Button>
          </>
        }
      >
        <form id="trip-form" onSubmit={handleCreateTrip} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Shipment Reference" className="sm:col-span-2">
            <Select value={shipmentId} onChange={(e) => setShipmentId(e.target.value)}>
              {shipments.slice(0, 50).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} — {s.origin} → {s.destination}
                </option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Vehicle" required>
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.registrationNumber} ({v.status})</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Driver" required>
            <Select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>{d.fullName}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Origin" required>
            <Input value={origin} onChange={(e) => setOrigin(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Destination" required>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Planned Distance (km)" required>
            <Input type="number" value={plannedDistanceKm} onChange={(e) => setPlannedDistanceKm(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Departure Date" required>
            <Input type="date" value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Expected Arrival" required>
            <Input type="date" value={expectedArrival} onChange={(e) => setExpectedArrival(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Fuel Estimate (INR)">
            <Input type="number" value={fuelExpenses} onChange={(e) => setFuelExpenses(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Toll Estimate (INR)">
            <Input type="number" value={tollExpenses} onChange={(e) => setTollExpenses(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Other Expenses (INR)">
            <Input type="number" value={otherExpenses} onChange={(e) => setOtherExpenses(e.target.value)} />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
