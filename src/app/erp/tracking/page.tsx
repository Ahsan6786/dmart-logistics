"use client";

import React, { useMemo, useState } from "react";
import {
  Copy,
  Download,
  Layers,
  LocateFixed,
  Mail,
  Minus,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Truck,
  X,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { cn, downloadDemoDocument, formatDateTime, formatINR } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import type { Shipment, ShipmentStatus } from "@/types/erp";

type FilterTab = "ALL" | "IN_TRANSIT" | "DELIVERED";
type OverlayTab = "info" | "tracking" | "docs";
type MapMode = "map" | "satellite";

function getProgressPercent(status: ShipmentStatus): number {
  switch (status) {
    case "Booked":
      return 8;
    case "Confirmed":
      return 18;
    case "Picked Up":
      return 32;
    case "In Transit":
      return 58;
    case "At Warehouse":
      return 70;
    case "Out for Delivery":
      return 85;
    case "Delivered":
      return 100;
    case "Delayed":
      return 48;
    case "Cancelled":
      return 0;
  }
}

function getStatusPillStyle(status: ShipmentStatus): string {
  if (status === "Delivered") {
    return "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]";
  }
  if (status === "In Transit" || status === "Out for Delivery" || status === "Picked Up" || status === "Confirmed") {
    return "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]";
  }
  if (status === "Delayed" || status === "Cancelled") {
    return "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]";
  }
  return "bg-[#FEF9C3] text-[#854D0E] border-[#FDE047]";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function TrackingPage() {
  const shipments = useErpStore((s) => s.shipments);
  const customers = useErpStore((s) => s.customers);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const addShipment = useErpStore((s) => s.addShipment);
  const updateShipmentStatus = useErpStore((s) => s.updateShipmentStatus);
  const deleteShipment = useErpStore((s) => s.deleteShipment);
  const addToast = useErpStore((s) => s.addToast);
  const language = useErpStore((s) => s.settings.language);
  const t = useT(language ?? "en");

  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [selectedId, setSelectedId] = useState<string>(shipments[495]?.id ?? shipments[0]?.id ?? "");
  const [overlayOpen, setOverlayOpen] = useState(true);
  const [overlayTab, setOverlayTab] = useState<OverlayTab>("tracking");
  const [mapMode, setMapMode] = useState<MapMode>("map");
  const [showFleetPins, setShowFleetPins] = useState(true);
  const [zoom, setZoom] = useState(1);

  // Add Load modal state
  const [addOpen, setAddOpen] = useState(false);
  const [newCustomerId, setNewCustomerId] = useState(customers[0]?.id ?? "");
  const [newOrigin, setNewOrigin] = useState("Mumbai");
  const [newDest, setNewDest] = useState("Delhi NCR");
  const [newCargo, setNewCargo] = useState("Industrial Electronics Pallet");
  const [newFreight, setNewFreight] = useState("48000");

  // Status edit modal
  const [editStatusOpen, setEditStatusOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState<ShipmentStatus>("In Transit");

  const counts = useMemo(() => {
    const inTransit = shipments.filter((s) =>
      ["In Transit", "Picked Up", "Out for Delivery", "Confirmed", "At Warehouse"].includes(s.status)
    ).length;
    const delivered = shipments.filter((s) => s.status === "Delivered").length;
    return { all: shipments.length, inTransit, delivered };
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments
      .filter((s) => {
        if (filterTab === "IN_TRANSIT") {
          if (!["In Transit", "Picked Up", "Out for Delivery", "Confirmed", "At Warehouse"].includes(s.status)) {
            return false;
          }
        } else if (filterTab === "DELIVERED" && s.status !== "Delivered") {
          return false;
        }
        if (!q) return true;
        return (
          s.id.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.origin.toLowerCase().includes(q) ||
          s.destination.toLowerCase().includes(q)
        );
      })
      .slice(0, 40);
  }, [shipments, filterTab, search]);

  const selected: Shipment | undefined =
    shipments.find((s) => s.id === selectedId) ?? filteredShipments[0] ?? shipments[0];

  const handleCreateLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === newCustomerId);
    const veh = vehicles[0];
    const drv = drivers[0];
    const id = `SHP-2026-${String(shipments.length + 1).padStart(4, "0")}`;
    const today = "2026-12-30";
    const freight = Number(newFreight) || 35000;
    const tax = Math.round(freight * 0.18);

    addShipment({
      id,
      customerId: newCustomerId,
      customerName: cust?.name ?? "Enterprise Client",
      bookingDate: today,
      origin: newOrigin,
      destination: newDest,
      pickupAddress: `${newOrigin} Freight Terminal`,
      deliveryAddress: `${newDest} Logistics Park`,
      shipmentType: "FTL",
      cargoDescription: newCargo,
      weightKg: 4200,
      volumeCbm: 16,
      packages: 32,
      transportMode: "Road",
      vehicleId: veh?.id ?? "VEH-001",
      vehicleReg: veh?.registrationNumber ?? "MH-04-AA-1000",
      driverId: drv?.id ?? "DRV-001",
      driverName: drv?.fullName ?? "Rajesh Sharma",
      expectedPickup: today,
      expectedDelivery: "2027-01-03",
      actualDelivery: null,
      freightCharges: freight,
      additionalCharges: 1500,
      insurance: 750,
      tax,
      totalAmount: freight + 1500 + 750 + tax,
      paymentStatus: "Unpaid",
      status: "In Transit",
      documents: [
        { id: `DOC-${Date.now()}`, name: `Lorry Receipt (${id})`, type: "LR / Consignment Note", date: today },
      ],
      history: [
        {
          id: `HIST-${Date.now()}-1`,
          timestamp: `${today}T09:00:00`,
          status: "Booked",
          location: newOrigin,
          note: "Load created and dispatched.",
          updatedBy: "Operations Desk",
        },
        {
          id: `HIST-${Date.now()}-2`,
          timestamp: `${today}T13:30:00`,
          status: "In Transit",
          location: `${newOrigin} Highway Corridor`,
          note: "Vehicle departed origin hub.",
          updatedBy: drv?.fullName ?? "Driver",
        },
      ],
    });
    setSelectedId(id);
    setOverlayOpen(true);
    addToast({ title: "Load Added", description: `${id} is now active on the tracking map.`, variant: "success" });
    setAddOpen(false);
  };

  const progress = selected ? getProgressPercent(selected.status) : 50;

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-3rem)] lg:h-[calc(100vh-3rem)] bg-white lg:overflow-hidden">
      {/* LEFT PANE: Tracking Loads List */}
      <div className="w-full lg:w-[400px] xl:w-[430px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] bg-white flex flex-col max-h-[520px] lg:max-h-none lg:h-full">
        <div className="p-4 pb-3 space-y-3 border-b border-[#E5E7EB]">
          <h1 className="text-lg font-semibold text-[#172B4D] tracking-tight">
            {t("trackingLoads")}
          </h1>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("search")}
              className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white pl-9 pr-3 text-xs text-[#172B4D] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setFilterTab("ALL")}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer whitespace-nowrap transition-colors",
                filterTab === "ALL"
                  ? "bg-[#FACC15] text-[#141518] border-[#FACC15]"
                  : "bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F7F8FA]"
              )}
            >
              <span>{t("allLoads")}</span>
              <span className="tabular-nums opacity-75">{counts.all}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("IN_TRANSIT")}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer whitespace-nowrap transition-colors",
                filterTab === "IN_TRANSIT"
                  ? "bg-[#FACC15] text-[#141518] border-[#FACC15]"
                  : "bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F7F8FA]"
              )}
            >
              <span>{t("inTransit")}</span>
              <span className="tabular-nums opacity-75">{counts.inTransit}</span>
            </button>
            <button
              type="button"
              onClick={() => setFilterTab("DELIVERED")}
              className={cn(
                "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer whitespace-nowrap transition-colors",
                filterTab === "DELIVERED"
                  ? "bg-[#FACC15] text-[#141518] border-[#FACC15]"
                  : "bg-white text-[#4B5563] border-[#E5E7EB] hover:bg-[#F7F8FA]"
              )}
            >
              <span>{t("delivered")}</span>
              <span className="tabular-nums opacity-75">{counts.delivered}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFleetPins((v) => !v)}
              title="Toggle fleet pins on map"
              className="ml-auto h-8 w-8 shrink-0 rounded-lg border border-[#E5E7EB] bg-white flex items-center justify-center text-[#4B5563] hover:bg-[#F7F8FA] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Load Cards */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAFAFB]">
          {filteredShipments.map((sh) => {
            const isSelected = selected?.id === sh.id;
            const pct = getProgressPercent(sh.status);
            return (
              <div
                key={sh.id}
                onClick={() => {
                  setSelectedId(sh.id);
                  setOverlayOpen(true);
                }}
                className={cn(
                  "rounded-xl border p-3.5 bg-white cursor-pointer transition-all",
                  isSelected
                    ? "border-[#141518] shadow-sm"
                    : "border-[#E5E7EB] hover:border-[#D1D5DB]"
                )}
              >
                {/* Card Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-7 w-7 rounded-lg bg-[#F7F8FA] border border-[#E5E7EB] flex items-center justify-center shrink-0">
                      <Package className="w-3.5 h-3.5 text-[#172B4D]" />
                    </span>
                    <span className="text-xs font-semibold font-mono text-[#172B4D] truncate">
                      #{sh.id}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 text-[11px] font-medium rounded-md border",
                      getStatusPillStyle(sh.status)
                    )}
                  >
                    {sh.status}
                  </span>
                </div>

                {/* Progress Bar with Truck */}
                <div className="mt-3.5 mb-2 relative flex items-center">
                  <span className="h-2 w-2 rounded-full bg-[#141518] shrink-0" />
                  <div className="flex-1 h-[2px] bg-[#E5E7EB] mx-1 relative">
                    <div
                      className="h-full bg-[#141518]"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 bg-white px-0.5"
                      style={{ left: `${Math.max(8, Math.min(92, pct))}%` }}
                    >
                      <Truck className="w-3.5 h-3.5 text-[#141518]" />
                    </span>
                  </div>
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full shrink-0",
                      pct === 100 ? "bg-[#141518]" : "bg-[#D1D5DB]"
                    )}
                  />
                </div>

                {/* Addresses */}
                <div className="flex items-start justify-between gap-3 text-[11px] text-[#6B7280] leading-snug">
                  <div className="max-w-[46%] truncate" title={sh.pickupAddress}>
                    {sh.pickupAddress}
                  </div>
                  <div className="max-w-[46%] text-right truncate" title={sh.deliveryAddress}>
                    {sh.deliveryAddress}
                  </div>
                </div>

                {/* Customer Footer */}
                <div className="mt-3 pt-2.5 border-t border-[#F3F4F6] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-7 w-7 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[10px] font-semibold flex items-center justify-center shrink-0">
                      {getInitials(sh.customerName)}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-xs font-medium text-[#172B4D] truncate">
                        {sh.customerName}
                      </div>
                      <div className="text-[10px] text-[#9CA3AF]">{t("customer")}</div>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        addToast({
                          title: "Message Queued",
                          description: `Dispatch update prepared for ${sh.customerName}.`,
                          variant: "info",
                        })
                      }
                      className="h-7 w-7 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:bg-[#F7F8FA] cursor-pointer"
                      title="Message Customer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addToast({
                          title: "Driver Contact",
                          description: `${sh.driverName} (${sh.vehicleReg})`,
                          variant: "info",
                        })
                      }
                      className="h-7 w-7 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:bg-[#F7F8FA] cursor-pointer"
                      title="Call Driver"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Sticky + Add Load Button */}
        <div className="p-3 border-t border-[#E5E7EB] bg-white">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="w-full h-10 rounded-xl bg-[#141518] hover:bg-[#23252A] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t("addLoad")}
          </button>
        </div>
      </div>

      {/* RIGHT PANE: High-Definition Interactive Vector Map + Floating Card */}
      <div className="flex-1 relative overflow-hidden bg-[#F5F3EC] h-[460px] lg:h-auto lg:min-h-[420px]">
        {/* Map / Satellite / Layers Top-Right Controls */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-1 flex items-center shadow-sm">
            <button
              type="button"
              onClick={() => setMapMode("map")}
              className={cn(
                "px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                mapMode === "map"
                  ? "bg-[#FACC15] text-[#141518]"
                  : "text-[#4B5563] hover:text-[#172B4D]"
              )}
            >
              {t("map")}
            </button>
            <button
              type="button"
              onClick={() => setMapMode("satellite")}
              className={cn(
                "px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                mapMode === "satellite"
                  ? "bg-[#FACC15] text-[#141518]"
                  : "text-[#4B5563] hover:text-[#172B4D]"
              )}
            >
              {t("satellite")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowFleetPins((v) => !v)}
            className={cn(
              "h-9 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 shadow-sm cursor-pointer",
              showFleetPins
                ? "bg-white border-[#E5E7EB] text-[#172B4D]"
                : "bg-[#F3F4F6] border-[#E5E7EB] text-[#6B7280]"
            )}
          >
            <Layers className="w-3.5 h-3.5" />
            {t("layers")}
          </button>
        </div>

        {/* Zoom & Recenter Controls Bottom-Right */}
        <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="h-9 w-9 rounded-xl bg-white border border-[#E5E7EB] shadow-sm flex items-center justify-center text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
            title="Recenter"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-sm flex flex-col overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
              className="h-8 w-9 flex items-center justify-center text-[#172B4D] hover:bg-[#F7F8FA] border-b border-[#E5E7EB] cursor-pointer"
              title="Zoom In"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.1).toFixed(2))))}
              className="h-8 w-9 flex items-center justify-center text-[#172B4D] hover:bg-[#F7F8FA] cursor-pointer"
              title="Zoom Out"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* High-Definition Vector Map Canvas */}
        <div
          className="w-full h-full transition-transform duration-200 origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          <svg
            viewBox="0 0 1000 720"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
          >
            {/* Base Land */}
            <rect
              width="1000"
              height="720"
              fill={mapMode === "satellite" ? "#1E293B" : "#F5F3EC"}
            />

            {/* Parks / Green Zones */}
            <path
              d="M 80 80 L 240 60 L 280 180 L 120 220 Z"
              fill={mapMode === "satellite" ? "#1E3A2F" : "#DCEFD8"}
            />
            <path
              d="M 620 420 L 820 390 L 870 540 L 660 580 Z"
              fill={mapMode === "satellite" ? "#1E3A2F" : "#DCEFD8"}
            />
            <path
              d="M 320 560 L 490 540 L 510 670 L 300 680 Z"
              fill={mapMode === "satellite" ? "#1E3A2F" : "#DCEFD8"}
            />

            {/* River / Water Body */}
            <path
              d="M -20 420 C 180 390, 290 520, 460 470 C 610 425, 740 240, 1020 260"
              fill="none"
              stroke={mapMode === "satellite" ? "#0F3D5E" : "#BEE3F8"}
              strokeWidth="26"
              strokeLinecap="round"
            />

            {/* Secondary Street Grid */}
            <g
              stroke={mapMode === "satellite" ? "#334155" : "#FFFFFF"}
              strokeWidth="4"
              opacity="0.9"
            >
              <line x1="0" y1="120" x2="1000" y2="150" />
              <line x1="0" y1="260" x2="1000" y2="210" />
              <line x1="0" y1="530" x2="1000" y2="590" />
              <line x1="190" y1="0" x2="230" y2="720" />
              <line x1="420" y1="0" x2="390" y2="720" />
              <line x1="650" y1="0" x2="710" y2="720" />
              <line x1="860" y1="0" x2="820" y2="720" />
            </g>

            {/* Major National Highways (Warm Yellow/Amber) */}
            <g
              fill="none"
              stroke={mapMode === "satellite" ? "#64748B" : "#FDE68A"}
              strokeWidth="8"
              strokeLinecap="round"
            >
              <path d="M 120 720 Q 340 440 520 340 T 940 40" />
              <path d="M 0 320 Q 450 300 720 480 T 1000 620" />
              <path d="M 540 0 Q 520 240 610 430 T 520 720" />
            </g>

            {/* Active Shipment Route: Completed Leg (Solid Blue) */}
            <path
              d="M 740 165 L 705 225 L 725 275 L 650 335 L 580 430"
              fill="none"
              stroke="#2563EB"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Active Shipment Route: Remaining Leg (Dashed Dark/Blue) */}
            <path
              d="M 580 430 L 555 510 L 490 545 L 430 605"
              fill="none"
              stroke={mapMode === "satellite" ? "#93C5FD" : "#141518"}
              strokeWidth="3.5"
              strokeDasharray="7 7"
              strokeLinecap="round"
            />

            {/* Origin Marker */}
            <circle cx="740" cy="165" r="7" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />

            {/* Destination Marker */}
            <circle cx="430" cy="605" r="7" fill="#141518" stroke="#FFFFFF" strokeWidth="2.5" />

            {/* Active Truck Pulse Halo */}
            <circle cx="580" cy="430" r="22" fill="#2563EB" opacity="0.18" />
            <circle cx="580" cy="430" r="15" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
          </svg>

          {/* Active Truck Icon Overlay */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: "58%", top: "59.7%" }}
          >
            <Truck className="w-4 h-4 text-white" />
          </div>

          {/* Origin Address Callout */}
          {selected && (
            <div
              className="absolute -translate-y-1/2 bg-white border border-[#E5E7EB] rounded-xl px-3 py-2 shadow-md flex items-center gap-2 max-w-[190px] overflow-hidden"
              style={{ right: "3%", top: "23%" }}
            >
              <span className="h-6 w-6 rounded-full bg-[#141518] text-white flex items-center justify-center shrink-0">
                <ArrowUp className="w-3.5 h-3.5" />
              </span>
              <div className="text-[11px] leading-tight text-[#172B4D] min-w-0 flex-1">
                <div className="font-semibold truncate">{selected.origin}</div>
                <div className="text-[#6B7280] truncate">{selected.pickupAddress}</div>
              </div>
            </div>
          )}

          {/* Destination Address Callout */}
          {selected && (
            <div
              className="absolute -translate-y-1/2 bg-white border border-[#E5E7EB] rounded-xl px-3 py-2 shadow-md flex items-center gap-2 max-w-[200px] overflow-hidden"
              style={{ left: "44%", top: "84%" }}
            >
              <span className="h-6 w-6 rounded-full bg-[#141518] text-white flex items-center justify-center shrink-0">
                <ArrowDown className="w-3.5 h-3.5" />
              </span>
              <div className="text-[11px] leading-tight text-[#172B4D] min-w-0 flex-1">
                <div className="font-semibold truncate">{selected.destination}</div>
                <div className="text-[#6B7280] truncate">{selected.deliveryAddress}</div>
              </div>
            </div>
          )}

          {/* Surrounding Fleet Pins */}
          {showFleetPins &&
            [
              { left: "68%", top: "17%", reg: vehicles[1]?.registrationNumber ?? "MH-04-AB-1017" },
              { left: "46%", top: "54%", reg: vehicles[2]?.registrationNumber ?? "DL-01-CD-1034" },
              { left: "89%", top: "39%", reg: vehicles[3]?.registrationNumber ?? "KA-01-EF-1051" },
              { left: "86%", top: "68%", reg: vehicles[4]?.registrationNumber ?? "TN-02-GH-1068" },
              { left: "73%", top: "82%", reg: vehicles[5]?.registrationNumber ?? "GJ-01-IJ-1085" },
            ].map((pin) => (
              <button
                key={pin.reg}
                type="button"
                onClick={() =>
                  addToast({
                    title: `Vehicle ${pin.reg}`,
                    description: "Active fleet unit on regional corridor (demo position).",
                    variant: "info",
                  })
                }
                style={{ left: pin.left, top: pin.top }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-[#141518] text-white border-2 border-white shadow-md flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
                title={pin.reg}
              >
                <Truck className="w-3.5 h-3.5" />
              </button>
            ))}
        </div>

        {/* FLOATING OVERLAY CARD (Top-Left of Map) */}
        {selected && overlayOpen && (
          <div className="absolute top-4 left-4 z-20 w-[320px] max-w-[calc(100%-2rem)] bg-white border border-[#E5E7EB] rounded-2xl shadow-lg overflow-hidden">
            {/* Overlay Header */}
            <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
              <div className="text-xs font-semibold font-mono text-[#172B4D]">
                No: #{selected.id}
              </div>
              <div className="flex items-center gap-1 text-[#6B7280]">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(selected.id);
                    addToast({ title: "Copied", description: selected.id, variant: "info" });
                  }}
                  className="p-1 hover:text-[#172B4D] cursor-pointer"
                  title="Copy ID"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNextStatus(selected.status);
                    setEditStatusOpen(true);
                  }}
                  className="p-1 hover:text-[#172B4D] cursor-pointer"
                  title="Update Status"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteShipment(selected.id);
                    addToast({ title: "Load Deleted", description: selected.id, variant: "warning" });
                  }}
                  className="p-1 hover:text-[#DC2626] cursor-pointer"
                  title="Delete Load"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOverlayOpen(false)}
                  className="p-1 hover:text-[#172B4D] cursor-pointer"
                  title="Close"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3 Pill Tabs */}
            <div className="px-4 pt-3 pb-2 flex items-center gap-1.5">
              {(
                [
                  { id: "info", label: t("loadInfo") },
                  { id: "tracking", label: t("navTracking") },
                  { id: "docs", label: t("docs") },
                ] as const
              ).map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setOverlayTab(tabItem.id)}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    overlayTab === tabItem.id
                      ? "bg-[#FACC15] text-[#141518]"
                      : "bg-[#F7F8FA] text-[#4B5563] hover:bg-[#F3F4F6]"
                  )}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            {/* Overlay Body */}
            <div className="p-4 pt-2 max-h-[340px] overflow-y-auto text-xs">
              {overlayTab === "tracking" && (
                <div className="space-y-3">
                  {[...selected.history].reverse().map((ev, idx) => (
                    <div key={ev.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "h-2.5 w-2.5 rounded-full mt-1",
                            idx === 0
                              ? "bg-[#2563EB] ring-4 ring-[#EFF6FF]"
                              : idx === selected.history.length - 1
                                ? "bg-[#141518]"
                                : "bg-[#2563EB]"
                          )}
                        />
                        {idx < selected.history.length - 1 && (
                          <span className="w-px flex-1 border-l border-dashed border-[#D1D5DB] my-1" />
                        )}
                      </div>
                      <div className="pb-2">
                        <div className="font-semibold text-[#172B4D]">{ev.status}</div>
                        <div className="text-[11px] text-[#4B5563] mt-0.5">{ev.location}</div>
                        <div className="text-[11px] text-[#9CA3AF] tabular-nums mt-0.5">
                          {formatDateTime(ev.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#F3F4F6] text-[10px] text-[#9CA3AF]">
                    Demo tracking data ({progress}% corridor progress) — not live GPS.
                  </div>
                </div>
              )}

              {overlayTab === "info" && (
                <div className="space-y-2">
                  <div className="flex justify-between py-1 border-b border-[#F3F4F6]">
                    <span className="text-[#6B7280]">Cargo</span>
                    <span className="font-medium text-right">{selected.cargoDescription}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F3F4F6]">
                    <span className="text-[#6B7280]">Weight / Volume</span>
                    <span className="tabular-nums">{selected.weightKg} kg · {selected.volumeCbm} CBM</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F3F4F6]">
                    <span className="text-[#6B7280]">Vehicle</span>
                    <span className="font-mono">{selected.vehicleReg}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F3F4F6]">
                    <span className="text-[#6B7280]">Driver</span>
                    <span>{selected.driverName}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#6B7280]">Total Amount</span>
                    <span className="font-semibold tabular-nums">{formatINR(selected.totalAmount)}</span>
                  </div>
                </div>
              )}

              {overlayTab === "docs" && (
                <div className="space-y-2">
                  {selected.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-2.5 border border-[#E5E7EB] rounded-lg flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#172B4D] truncate">{doc.name}</div>
                        <div className="text-[10px] text-[#6B7280]">{doc.type}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadDemoDocument(
                            `${selected.id}-${doc.id}.txt`,
                            `LOGIFLOW ERP\nDocument: ${doc.name}\nShipment: ${selected.id}\nCustomer: ${selected.customerName}\n`
                          )
                        }
                        className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Load Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Load"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="add-load-form">Add Load</Button>
          </>
        }
      >
        <form id="add-load-form" onSubmit={handleCreateLoad} className="space-y-3">
          <FieldWrapper label="Customer" required>
            <Select value={newCustomerId} onChange={(e) => setNewCustomerId(e.target.value)}>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-2">
            <FieldWrapper label="Origin" required>
              <Input value={newOrigin} onChange={(e) => setNewOrigin(e.target.value)} required />
            </FieldWrapper>
            <FieldWrapper label="Destination" required>
              <Input value={newDest} onChange={(e) => setNewDest(e.target.value)} required />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Cargo Description" required>
            <Input value={newCargo} onChange={(e) => setNewCargo(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Freight Charges (INR)" required>
            <Input type="number" value={newFreight} onChange={(e) => setNewFreight(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>

      {/* Edit Status Modal */}
      <Modal
        open={editStatusOpen}
        onClose={() => setEditStatusOpen(false)}
        title={`Update Load Status — #${selected?.id ?? ""}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditStatusOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (selected) {
                  updateShipmentStatus(selected.id, nextStatus, selected.origin, `Status updated to ${nextStatus}.`);
                  addToast({ title: "Status Updated", description: `${selected.id} → ${nextStatus}`, variant: "success" });
                }
                setEditStatusOpen(false);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <FieldWrapper label="Shipment Status" required>
          <Select value={nextStatus} onChange={(e) => setNextStatus(e.target.value as ShipmentStatus)}>
            {[
              "Booked",
              "Confirmed",
              "Picked Up",
              "In Transit",
              "At Warehouse",
              "Out for Delivery",
              "Delivered",
              "Delayed",
              "Cancelled",
            ].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </Select>
        </FieldWrapper>
      </Modal>
    </div>
  );
}
