"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatNumber } from "@/lib/utils";

export default function RoutePlanningPage() {
  const routes = useErpStore((s) => s.routes);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const addRoute = useErpStore((s) => s.addRoute);
  const deleteRoute = useErpStore((s) => s.deleteRoute);
  const addToast = useErpStore((s) => s.addToast);

  const [selectedId, setSelectedId] = useState(routes[0]?.id ?? "");
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("Mumbai");
  const [midStop, setMidStop] = useState("Vadodara");
  const [destination, setDestination] = useState("Delhi NCR");
  const [dist1, setDist1] = useState("420");
  const [dist2, setDist2] = useState("980");
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id ?? "");
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? "");

  const selected = routes.find((r) => r.id === selectedId) ?? routes[0];

  const handleCreateRoute = (e: React.FormEvent) => {
    e.preventDefault();
    const d1 = Number(dist1) || 200;
    const d2 = Number(dist2) || 300;
    const totalDist = d1 + d2;
    const veh = vehicles.find((v) => v.id === vehicleId);
    const drv = drivers.find((d) => d.id === driverId);
    const id = `RTE-${String(routes.length + 1).padStart(3, "0")}`;

    addRoute({
      id,
      name: name || `${origin} — ${destination} Corridor`,
      origin,
      destination,
      stops: [
        { id: `STP-1`, city: origin, distanceFromPrevKm: 0, etaHours: 0 },
        ...(midStop.trim()
          ? [{ id: `STP-2`, city: midStop.trim(), distanceFromPrevKm: d1, etaHours: Math.round(d1 / 48) }]
          : []),
        { id: `STP-3`, city: destination, distanceFromPrevKm: d2, etaHours: Math.round(d2 / 48) },
      ],
      vehicleId: veh?.id ?? null,
      vehicleReg: veh?.registrationNumber ?? null,
      driverId: drv?.id ?? null,
      driverName: drv?.fullName ?? null,
      plannedDistanceKm: totalDist,
      estimatedHours: Math.round(totalDist / 48),
      estimatedFuelLiters: Math.round(totalDist / 3.8),
      status: "Scheduled",
    });

    setSelectedId(id);
    addToast({ title: "Route Created", description: `${id} added to route planner.`, variant: "success" });
    setModalOpen(false);
    setName("");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Route Planning"
        description="Multi-stop freight corridor planning, distance & fuel estimation, and fleet assignment."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Route Planning" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Create Route
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Route List */}
        <Card className="lg:col-span-1">
          <CardHeader title="Configured Routes" subtitle={`${routes.length} freight corridors`} />
          <div className="divide-y divide-[#E5E7EB] max-h-[600px] overflow-y-auto">
            {routes.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`p-3.5 cursor-pointer transition-colors ${
                  selected?.id === r.id ? "bg-[#EFF6FF]" : "hover:bg-[#F7F8FA]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#172B4D]">{r.id}</span>
                  <Badge>{r.status}</Badge>
                </div>
                <div className="text-xs font-medium text-[#172B4D] mt-1">{r.name}</div>
                <div className="text-[11px] text-[#6B7280] mt-0.5 tabular-nums">
                  {formatNumber(r.plannedDistanceKm)} km · ~{r.estimatedHours} hrs · {r.stops.length} stops
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Clean Route Visualization */}
        <Card className="lg:col-span-2">
          {selected ? (
            <>
              <CardHeader
                title={`${selected.id} — ${selected.name}`}
                subtitle={`Assigned Vehicle: ${selected.vehicleReg ?? "Unassigned"} · Driver: ${selected.driverName ?? "Unassigned"}`}
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      deleteRoute(selected.id);
                      addToast({ title: "Route Removed", description: selected.id, variant: "warning" });
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#DC2626]" />
                  </Button>
                }
              />
              <CardBody className="space-y-5">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                    <div className="text-[#6B7280]">Total Planned Distance</div>
                    <div className="text-base font-semibold tabular-nums mt-0.5">
                      {formatNumber(selected.plannedDistanceKm)} km
                    </div>
                  </div>
                  <div className="p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                    <div className="text-[#6B7280]">Estimated Travel Time</div>
                    <div className="text-base font-semibold tabular-nums mt-0.5">
                      {selected.estimatedHours} hours
                    </div>
                  </div>
                  <div className="p-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                    <div className="text-[#6B7280]">Estimated Diesel Fuel</div>
                    <div className="text-base font-semibold tabular-nums mt-0.5">
                      {formatNumber(selected.estimatedFuelLiters)} Liters
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
                    Ordered Corridor Stops
                  </h4>
                  <div className="space-y-0 border border-[#E5E7EB] rounded-md divide-y divide-[#E5E7EB]">
                    {selected.stops.map((stop, idx) => (
                      <div key={stop.id} className="p-3.5 flex items-center justify-between bg-white">
                        <div className="flex items-center gap-3">
                          <span
                            className={`h-6 w-6 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                              idx === 0
                                ? "bg-[#2563EB] text-white"
                                : idx === selected.stops.length - 1
                                  ? "bg-[#059669] text-white"
                                  : "bg-[#F3F4F6] text-[#172B4D] border border-[#E5E7EB]"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-xs font-semibold text-[#172B4D]">{stop.city}</div>
                            <div className="text-[11px] text-[#6B7280]">
                              {idx === 0
                                ? "Origin Hub"
                                : idx === selected.stops.length - 1
                                  ? "Final Destination"
                                  : "Intermediate Transit Stop"}
                            </div>
                          </div>
                        </div>
                        <div className="text-right text-xs tabular-nums">
                          <div className="font-medium text-[#172B4D]">
                            {idx === 0 ? "0 km" : `+${formatNumber(stop.distanceFromPrevKm)} km`}
                          </div>
                          <div className="text-[11px] text-[#6B7280]">
                            {idx === 0 ? "Start" : `+${stop.etaHours} hrs ETA`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </>
          ) : (
            <CardBody className="py-12 text-center text-xs text-[#6B7280]">
              Select a route to inspect stops and fuel estimates.
            </CardBody>
          )}
        </Card>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Freight Route"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="route-form">Save Route</Button>
          </>
        }
      >
        <form id="route-form" onSubmit={handleCreateRoute} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Route Name" className="sm:col-span-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mumbai — Delhi Western Express" />
          </FieldWrapper>
          <FieldWrapper label="Origin City" required>
            <Input value={origin} onChange={(e) => setOrigin(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Intermediate Stop">
            <Input value={midStop} onChange={(e) => setMidStop(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Destination City" required>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Leg 1 Distance (km)" required>
            <Input type="number" value={dist1} onChange={(e) => setDist1(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Leg 2 Distance (km)" required>
            <Input type="number" value={dist2} onChange={(e) => setDist2(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Assigned Vehicle">
            <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.registrationNumber}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Assigned Driver">
            <Select value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>{d.fullName}</option>
              ))}
            </Select>
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
