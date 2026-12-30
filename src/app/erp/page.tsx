"use client";

import React, { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { RotateCcw } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { daysUntil, formatDate, formatINR, formatNumber } from "@/lib/utils";
import { useT } from "@/lib/i18n";
import type { ShipmentStatus } from "@/types/erp";

const STATUS_ORDER: ShipmentStatus[] = [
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

type WidgetId =
  | "volume"
  | "delivery"
  | "fleet"
  | "status"
  | "financial"
  | "alerts"
  | "recent";

const DEFAULT_SPANS: Record<WidgetId, 1 | 2 | 3> = {
  volume: 2,
  delivery: 1,
  fleet: 1,
  status: 1,
  financial: 1,
  alerts: 1,
  recent: 3,
};

const SPAN_CLASS: Record<1 | 2 | 3, string> = {
  1: "lg:col-span-1",
  2: "lg:col-span-2",
  3: "lg:col-span-3",
};

function DragResizeCard({
  span,
  onSpanChange,
  children,
}: {
  span: 1 | 2 | 3;
  onSpanChange: (next: 1 | 2 | 3) => void;
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previewSpan, setPreviewSpan] = useState<1 | 2 | 3 | null>(null);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startSpan = span;
    const cardWidth = cardRef.current?.getBoundingClientRect().width ?? 360;
    const stepPx = Math.max(120, cardWidth / startSpan);

    setDragging(true);
    setPreviewSpan(startSpan);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const deltaCols = Math.round(dx / (stepPx * 0.55));
      const clamped = Math.max(1, Math.min(3, startSpan + deltaCols)) as 1 | 2 | 3;
      setPreviewSpan(clamped);
    };

    const onUp = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const deltaCols = Math.round(dx / (stepPx * 0.55));
      const clamped = Math.max(1, Math.min(3, startSpan + deltaCols)) as 1 | 2 | 3;
      setDragging(false);
      setPreviewSpan(null);
      if (clamped !== startSpan) {
        onSpanChange(clamped);
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const activeSpan = previewSpan ?? span;

  return (
    <div
      ref={cardRef}
      className={`${SPAN_CLASS[activeSpan]} relative flex flex-col transition-all duration-150 ${
        dragging ? "ring-2 ring-[#2563EB] rounded-lg z-10" : ""
      }`}
    >
      {children}
      {dragging && (
        <div className="absolute bottom-7 right-2 z-20 px-2 py-0.5 rounded bg-[#141518] text-white text-[10px] font-medium pointer-events-none">
          {activeSpan} Col{activeSpan > 1 ? "s" : ""}
        </div>
      )}
      <div
        role="separator"
        aria-label="Drag to resize card"
        title="Drag left or right to resize card"
        onPointerDown={handlePointerDown}
        className="hidden lg:flex items-center justify-center absolute bottom-1 right-1 w-5 h-5 cursor-ew-resize text-[#9CA3AF] hover:text-[#2563EB] select-none z-10"
      >
        <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11 5L5 11M11 9L9 11" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

export default function ErpOverviewPage() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const shipments = useErpStore((s) => s.shipments);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const trips = useErpStore((s) => s.trips);
  const warehouses = useErpStore((s) => s.warehouses);
  const invoices = useErpStore((s) => s.invoices);
  const expenses = useErpStore((s) => s.expenses);
  const products = useErpStore((s) => s.products);
  const employees = useErpStore((s) => s.employees);
  const leaveRequests = useErpStore((s) => s.leaveRequests);
  const orders = useErpStore((s) => s.orders);
  const customers = useErpStore((s) => s.customers);
  const settings = useErpStore((s) => s.settings);

  const language = settings.language;
  const activeRole = mounted ? settings.activeRole : "Super Admin";
  const t = useT(mounted ? (language ?? "en") : "en");
  const [chartTab, setChartTab] = useState<"rings" | "modes" | "revenue">("rings");
  const [widgetSpans, setWidgetSpans] = useState<Record<WidgetId, 1 | 2 | 3>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("erp-overview-widget-spans-v1");
        if (saved) return { ...DEFAULT_SPANS, ...JSON.parse(saved) };
      } catch {
        // ignore parse errors
      }
    }
    return DEFAULT_SPANS;
  });

  const setWidgetSpan = (id: WidgetId, nextVal: 1 | 2 | 3) => {
    setWidgetSpans((prev) => {
      const next = { ...prev, [id]: nextVal };
      if (typeof window !== "undefined") {
        localStorage.setItem("erp-overview-widget-spans-v1", JSON.stringify(next));
      }
      return next;
    });
  };

  const resetSpans = () => {
    setWidgetSpans(DEFAULT_SPANS);
    if (typeof window !== "undefined") {
      localStorage.removeItem("erp-overview-widget-spans-v1");
    }
  };

  const metrics = useMemo(() => {
    const totalShipments = shipments.length;
    const activeStatuses = new Set<ShipmentStatus>([
      "Confirmed",
      "Picked Up",
      "In Transit",
      "At Warehouse",
      "Out for Delivery",
    ]);
    const activeShipments = shipments.filter((s) =>
      activeStatuses.has(s.status)
    ).length;
    const deliveredShipments = shipments.filter(
      (s) => s.status === "Delivered"
    ).length;
    const pendingShipments = shipments.filter(
      (s) => s.status === "Booked"
    ).length;
    const delayedShipments = shipments.filter(
      (s) => s.status === "Delayed"
    ).length;

    const totalRevenue = shipments
      .filter((s) => s.status !== "Cancelled")
      .reduce((sum, s) => sum + s.totalAmount, 0);

    const outstandingPayments = invoices
      .filter((inv) => inv.status !== "Draft" && inv.status !== "Cancelled")
      .reduce((sum, inv) => sum + Math.max(0, inv.totalAmount - inv.paidAmount), 0);

    const totalCollected = invoices
      .filter((inv) => inv.status !== "Draft" && inv.status !== "Cancelled")
      .reduce((sum, inv) => sum + inv.paidAmount, 0);

    const totalExpenses = expenses
      .filter((e) => e.status === "Approved")
      .reduce((sum, e) => sum + e.amount, 0);

    const fuelExpenses = expenses
      .filter((e) => e.category === "Fuel" && e.status === "Approved")
      .reduce((sum, e) => sum + e.amount, 0);

    const totalVehicles = vehicles.length;
    const availableVehicles = vehicles.filter((v) => v.status === "Available").length;
    const transitVehicles = vehicles.filter(
      (v) => v.status === "In Transit" || v.status === "Assigned"
    ).length;
    const maintenanceVehicles = vehicles.filter(
      (v) => v.status === "Maintenance"
    ).length;
    const fleetUtilization =
      totalVehicles > 0
        ? Math.round((transitVehicles / totalVehicles) * 100)
        : 0;

    const deliveredList = shipments.filter((s) => s.status === "Delivered");
    const onTimeCount = deliveredList.filter((s) => {
      if (!s.actualDelivery) return true;
      return s.actualDelivery <= s.expectedDelivery;
    }).length;
    const onTimePct =
      deliveredList.length > 0
        ? ((onTimeCount / deliveredList.length) * 100).toFixed(1)
        : "0.0";

    const monthBuckets: Record<string, { month: string; shipments: number; delivered: number; revenue: number }> = {};
    shipments.forEach((s) => {
      const mKey = s.bookingDate.slice(0, 7);
      if (!monthBuckets[mKey]) {
        const d = new Date(`${mKey}-01`);
        const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
        monthBuckets[mKey] = { month: label, shipments: 0, delivered: 0, revenue: 0 };
      }
      monthBuckets[mKey].shipments += 1;
      if (s.status === "Delivered") monthBuckets[mKey].delivered += 1;
      if (s.status !== "Cancelled") monthBuckets[mKey].revenue += Math.round(s.totalAmount / 100000);
    });
    const volumeSeries = Object.keys(monthBuckets)
      .sort()
      .map((k) => monthBuckets[k]);

    const modeMap: Record<string, number> = {};
    shipments.forEach((s) => {
      modeMap[s.shipmentType] = (modeMap[s.shipmentType] || 0) + 1;
    });
    const modeSeries = Object.entries(modeMap).map(([name, value]) => ({ name, value }));

    const ftlCount = shipments.filter((s) => s.shipmentType === "FTL" || s.shipmentType === "Container").length;
    const ltlExpCount = shipments.filter((s) => s.shipmentType === "LTL" || s.shipmentType === "Express").length;
    const coldAirCount = shipments.filter((s) => s.shipmentType === "Cold Chain" || s.shipmentType === "Air Freight").length;

    const paidCount = shipments.filter((s) => s.paymentStatus === "Paid").length;
    const partialPaidCount = shipments.filter((s) => s.paymentStatus === "Partially Paid").length;
    const unpaidCount = shipments.filter((s) => s.paymentStatus === "Unpaid").length;
    const paidPct = totalShipments > 0 ? Math.round((paidCount / totalShipments) * 100) : 0;
    const deliveredPct = totalShipments > 0 ? Math.round((deliveredShipments / totalShipments) * 100) : 0;

    const statusCounts = STATUS_ORDER.map((st) => ({
      status: st,
      count: shipments.filter((s) => s.status === st).length,
    }));

    const expiringVehicles = vehicles.filter((v) => {
      const d = daysUntil(v.insuranceExpiry);
      return d !== null && d <= 30;
    });
    const expiringDrivers = drivers.filter((dr) => {
      const d = daysUntil(dr.licenceExpiry);
      return d !== null && d <= 30;
    });
    const expiringDocsCount = expiringVehicles.length + expiringDrivers.length;

    const overdueInvoices = invoices.filter((i) => i.status === "Overdue");
    const lowStockProducts = products.filter((p) => p.availableQty < p.minStock);

    const recentShipments = [...shipments]
      .sort((a, b) => b.bookingDate.localeCompare(a.bookingDate))
      .slice(0, 8);

    // Warehouse metrics
    const totalWhCap = warehouses.reduce((s, w) => s + w.totalCapacitySqFt, 0);
    const usedWhCap = warehouses.reduce((s, w) => s + w.usedCapacitySqFt, 0);
    const whUtilPct = totalWhCap > 0 ? Math.round((usedWhCap / totalWhCap) * 100) : 0;
    const stockValue = products.reduce((s, p) => s + p.availableQty * p.unitCost, 0);

    // HR metrics
    const presentEmployees = employees.filter((e) => e.attendanceStatus === "Present").length;
    const monthlyPayroll = employees
      .filter((e) => e.status === "Active")
      .reduce((s, e) => s + e.salary, 0);
    const pendingLeaves = leaveRequests.filter((l) => l.status === "Pending");

    return {
      totalShipments,
      activeShipments,
      deliveredShipments,
      pendingShipments,
      delayedShipments,
      totalRevenue,
      outstandingPayments,
      totalCollected,
      totalExpenses,
      fuelExpenses,
      profitability: totalRevenue - totalExpenses,
      totalVehicles,
      availableVehicles,
      transitVehicles,
      maintenanceVehicles,
      fleetUtilization,
      onTimePct,
      onTimeCount,
      volumeSeries,
      modeSeries,
      ftlCount,
      ltlExpCount,
      coldAirCount,
      paidCount,
      partialPaidCount,
      unpaidCount,
      paidPct,
      deliveredPct,
      statusCounts,
      expiringDocsCount,
      expiringVehicles,
      expiringDrivers,
      overdueInvoices,
      lowStockProducts,
      recentShipments,
      totalWhCap,
      usedWhCap,
      whUtilPct,
      stockValue,
      presentEmployees,
      monthlyPayroll,
      pendingLeaves,
    };
  }, [shipments, vehicles, drivers, warehouses, invoices, expenses, products, employees, leaveRequests]);

  if (!mounted) {
    return (
      <div className="space-y-4">
        <PageHeader title="Overview" />
      </div>
    );
  }

  // FLEET MANAGER PANEL
  if (activeRole === "Fleet Manager") {
    const catMap: Record<string, number> = {};
    vehicles.forEach((v) => {
      catMap[v.category] = (catMap[v.category] || 0) + 1;
    });
    const catData = Object.entries(catMap).map(([name, value]) => ({ name, value }));

    return (
      <div className="space-y-5">
        <PageHeader
          title="Fleet Manager Panel"
          actions={
            <>
              <Link href="/erp/fleet"><Button variant="primary">Manage Fleet</Button></Link>
              <Link href="/erp/drivers"><Button variant="secondary">Drivers</Button></Link>
            </>
          }
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Total Vehicles" value={metrics.totalVehicles} />
          <KpiCard label="Available" value={metrics.availableVehicles} tone="success" />
          <KpiCard label="In Transit" value={metrics.transitVehicles} tone="info" subtext={`${metrics.fleetUtilization}% utilization`} />
          <KpiCard label="Maintenance" value={metrics.maintenanceVehicles} tone="warning" subtext={`${metrics.expiringDocsCount} expiring docs`} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader title="Fleet Composition by Category" />
            <CardBody className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={catData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#141518", borderColor: "#23252A", color: "#fff", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="value" name="Vehicles" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Compliance & Service Alerts" />
            <CardBody className="p-0 divide-y divide-[#E5E7EB] text-xs max-h-64 overflow-y-auto">
              {metrics.expiringVehicles.map((v) => (
                <div key={v.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-semibold">{v.registrationNumber}</div>
                    <div className="text-[#6B7280]">Insurance expires {formatDate(v.insuranceExpiry)}</div>
                  </div>
                  <Badge variant="warning">Expiring</Badge>
                </div>
              ))}
              {metrics.expiringDrivers.map((d) => (
                <div key={d.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{d.fullName}</div>
                    <div className="text-[#6B7280]">Licence {formatDate(d.licenceExpiry)}</div>
                  </div>
                  <Badge variant="danger">Licence</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
        <Card>
          <CardHeader title="Active Transport Trips" action={<Link href="/erp/transport" className="text-xs text-[#2563EB] hover:underline">All Trips</Link>} />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                  <th className="px-3.5 py-2 font-semibold uppercase text-[11px] text-[#4B5563]">Trip ID</th>
                  <th className="px-3.5 py-2 font-semibold uppercase text-[11px] text-[#4B5563]">Vehicle</th>
                  <th className="px-3.5 py-2 font-semibold uppercase text-[11px] text-[#4B5563]">Driver</th>
                  <th className="px-3.5 py-2 font-semibold uppercase text-[11px] text-[#4B5563]">Corridor</th>
                  <th className="px-3.5 py-2 font-semibold uppercase text-[11px] text-[#4B5563]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {trips.slice(0, 7).map((tr) => (
                  <tr key={tr.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-3.5 py-2 font-mono">{tr.id}</td>
                    <td className="px-3.5 py-2 font-mono">{tr.vehicleReg}</td>
                    <td className="px-3.5 py-2">{tr.driverName}</td>
                    <td className="px-3.5 py-2">{tr.origin} → {tr.destination}</td>
                    <td className="px-3.5 py-2"><Badge>{tr.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  // WAREHOUSE MANAGER PANEL
  if (activeRole === "Warehouse Manager") {
    const whData = warehouses.map((w) => ({
      name: w.city,
      used: Math.round((w.usedCapacitySqFt / w.totalCapacitySqFt) * 100),
    }));

    return (
      <div className="space-y-5">
        <PageHeader
          title="Warehouse Manager Panel"
          actions={
            <>
              <Link href="/erp/warehouses"><Button variant="primary">Warehouses</Button></Link>
              <Link href="/erp/inventory"><Button variant="secondary">Inventory</Button></Link>
            </>
          }
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Total Warehouses" value={warehouses.length} />
          <KpiCard label="Network Utilization" value={`${metrics.whUtilPct}%`} tone="info" />
          <KpiCard label="Inventory Value" value={formatINR(metrics.stockValue)} tone="success" />
          <KpiCard label="Low Stock Alerts" value={metrics.lowStockProducts.length} tone="danger" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader title="Warehouse Space Utilization (%)" />
            <CardBody className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={whData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: "#141518", borderColor: "#23252A", color: "#fff", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="used" name="Utilization %" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Low Stock SKUs" action={<Link href="/erp/inventory" className="text-xs text-[#2563EB] hover:underline">Manage</Link>} />
            <CardBody className="p-0 divide-y divide-[#E5E7EB] text-xs max-h-64 overflow-y-auto">
              {metrics.lowStockProducts.slice(0, 8).map((p) => (
                <div key={p.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono font-semibold truncate">{p.sku}</div>
                    <div className="text-[#6B7280] truncate">{p.name}</div>
                  </div>
                  <Badge variant="warning">{p.availableQty} / {p.minStock}</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  // FINANCE MANAGER PANEL
  if (activeRole === "Finance Manager") {
    const expByCat: Record<string, number> = {};
    expenses.filter((e) => e.status === "Approved").forEach((e) => {
      expByCat[e.category] = (expByCat[e.category] || 0) + e.amount;
    });
    const expData = Object.entries(expByCat).map(([name, value]) => ({ name, value }));

    return (
      <div className="space-y-5">
        <PageHeader
          title="Finance Manager Panel"
          actions={
            <>
              <Link href="/erp/invoicing"><Button variant="primary">Invoicing</Button></Link>
              <Link href="/erp/finance"><Button variant="secondary">Ledger</Button></Link>
            </>
          }
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Gross Revenue" value={formatINR(metrics.totalRevenue)} />
          <KpiCard label="Collected" value={formatINR(metrics.totalCollected)} tone="success" />
          <KpiCard label="Outstanding AR" value={formatINR(metrics.outstandingPayments)} tone="warning" />
          <KpiCard label="Approved Expenses" value={formatINR(metrics.totalExpenses)} tone="danger" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader title="Operating Expenses by Category" />
            <CardBody className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={expData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#141518", borderColor: "#23252A", color: "#fff", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="value" name="Spend (INR)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Overdue Invoices" action={<Link href="/erp/invoicing" className="text-xs text-[#2563EB] hover:underline">All Invoices</Link>} />
            <CardBody className="p-0 divide-y divide-[#E5E7EB] text-xs max-h-64 overflow-y-auto">
              {metrics.overdueInvoices.slice(0, 8).map((inv) => (
                <div key={inv.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono font-semibold">{inv.id}</div>
                    <div className="text-[#6B7280] truncate">{inv.customerName}</div>
                  </div>
                  <span className="font-semibold tabular-nums text-[#991B1B]">{formatINR(inv.totalAmount - inv.paidAmount)}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  // HR MANAGER PANEL
  if (activeRole === "HR Manager") {
    const deptMap: Record<string, number> = {};
    employees.forEach((e) => {
      deptMap[e.department] = (deptMap[e.department] || 0) + 1;
    });
    const deptData = Object.entries(deptMap).map(([name, value]) => ({ name, value }));

    return (
      <div className="space-y-5">
        <PageHeader
          title="HR Manager Panel"
          actions={
            <>
              <Link href="/erp/hr"><Button variant="primary">HR Directory</Button></Link>
              <Link href="/erp/drivers"><Button variant="secondary">Drivers</Button></Link>
            </>
          }
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Total Employees" value={employees.length} />
          <KpiCard label="Present Today" value={metrics.presentEmployees} tone="success" />
          <KpiCard label="Monthly Payroll" value={formatINR(metrics.monthlyPayroll)} tone="info" />
          <KpiCard label="Pending Leaves" value={metrics.pendingLeaves.length} tone="warning" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader title="Headcount by Department" />
            <CardBody className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#6B7280" }} />
                  <Tooltip contentStyle={{ backgroundColor: "#141518", borderColor: "#23252A", color: "#fff", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="value" name="Staff" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Pending Leave Requests" action={<Link href="/erp/hr" className="text-xs text-[#2563EB] hover:underline">Review</Link>} />
            <CardBody className="p-0 divide-y divide-[#E5E7EB] text-xs max-h-64 overflow-y-auto">
              {metrics.pendingLeaves.map((l) => (
                <div key={l.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{l.employeeName}</div>
                    <div className="text-[#6B7280]">{l.leaveType} · {l.days}d ({formatDate(l.fromDate)})</div>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  // SUPER ADMIN, OPERATIONS MANAGER, DISPATCHER, CUSTOMER SERVICE PANEL
  const panelHeading =
    activeRole === "Super Admin"
      ? t("overviewTitle")
      : `${activeRole} Panel`;

  return (
    <div className="space-y-5">
      <PageHeader
        title={panelHeading}
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={resetSpans} title="Reset widget sizes">
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Layout</span>
            </Button>
            <Link href="/erp/shipments">
              <Button variant="primary" size="md">
                {t("manageShipments")}
              </Button>
            </Link>
            {activeRole !== "Customer Service" && activeRole !== "Dispatcher" && (
              <Link href="/erp/reports">
                <Button variant="secondary" size="md">
                  {t("viewReports")}
                </Button>
              </Link>
            )}
          </>
        }
      />

      {/* 8 Top-level KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 2xl:grid-cols-8 gap-3">
        <KpiCard
          label={t("totalShipments")}
          value={formatNumber(metrics.totalShipments)}
          subtext={`${orders.length} orders`}
        />
        <KpiCard
          label={t("activeShipments")}
          value={formatNumber(metrics.activeShipments)}
          tone="info"
          subtext="In progress"
        />
        <KpiCard
          label={t("delivered")}
          value={formatNumber(metrics.deliveredShipments)}
          tone="success"
          subtext="POD confirmed"
        />
        <KpiCard
          label={t("pending")}
          value={formatNumber(metrics.pendingShipments)}
          tone="warning"
          subtext="Booked / awaiting"
        />
        <KpiCard
          label={t("delayed")}
          value={formatNumber(metrics.delayedShipments)}
          tone="danger"
          subtext="Attention required"
        />
        <KpiCard
          label={t("totalRevenue")}
          value={formatINR(metrics.totalRevenue)}
          subtext={`${customers.length} accounts`}
        />
        <KpiCard
          label={t("outstanding")}
          value={formatINR(metrics.outstandingPayments)}
          tone="warning"
          subtext="Receivables due"
        />
        <KpiCard
          label={t("fleetUtilization")}
          value={`${metrics.fleetUtilization}%`}
          tone="info"
          subtext={`${metrics.transitVehicles}/${metrics.totalVehicles} deployed`}
        />
      </div>

      {/* AWS Console Style Dense Flexible Widget Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 grid-flow-dense items-stretch">
        <DragResizeCard span={widgetSpans.volume} onSpanChange={(n) => setWidgetSpan("volume", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("shipmentVolume")}
            subtitle={
              chartTab === "rings"
                ? "Completion, freight mix & billing"
                : chartTab === "modes"
                  ? "Consignment volume by shipment type"
                  : "Monthly freight revenue"
            }
            action={
              <div className="flex items-center gap-1 bg-[#F7F8FA] p-1 rounded-lg border border-[#E5E7EB]">
                {(
                  [
                    { id: "rings", label: "Rings" },
                    { id: "modes", label: "Modes" },
                    { id: "revenue", label: "Revenue" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartTab(tab.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      chartTab === tab.id
                        ? "bg-white text-[#172B4D] shadow-xs border border-[#E5E7EB]"
                        : "text-[#6B7280] hover:text-[#172B4D]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            }
          />
          <CardBody className="flex-1 flex flex-col justify-between gap-4 pt-3">
            {chartTab === "rings" ? (
              <div
                className={
                  widgetSpans.volume === 1
                    ? "grid grid-cols-1 gap-3 flex-1"
                    : "grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1"
                }
              >
                {/* Ring 1: Delivery Completion */}
                <div
                  className={
                    widgetSpans.volume === 1
                      ? "flex items-center gap-3 p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0"
                      : "flex flex-col items-center justify-center p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0 overflow-hidden"
                  }
                >
                  <div className={widgetSpans.volume === 1 ? "w-20 h-20 relative shrink-0" : "w-28 h-28 relative shrink-0"}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Delivered", value: metrics.deliveredShipments },
                            { name: "Active", value: metrics.activeShipments + metrics.pendingShipments },
                            { name: "Delayed", value: metrics.delayedShipments },
                          ]}
                          dataKey="value"
                          innerRadius="64%"
                          outerRadius="90%"
                          paddingAngle={4}
                          cornerRadius={4}
                        >
                          <Cell fill="#10B981" />
                          <Cell fill="#2563EB" />
                          <Cell fill="#EF4444" />
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#141518",
                            borderColor: "#23252A",
                            color: "#FFFFFF",
                            fontSize: "11px",
                            borderRadius: "8px",
                          }}
                          itemStyle={{ color: "#FFFFFF" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-sm font-semibold text-[#172B4D] tabular-nums">
                        {metrics.deliveredPct}%
                      </span>
                    </div>
                  </div>
                  <div className={widgetSpans.volume === 1 ? "min-w-0 flex-1" : "mt-2 text-center min-w-0 w-full"}>
                    <div className="text-xs font-semibold text-[#172B4D] truncate">Completion Ring</div>
                    <div className={`mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-[#6B7280] ${widgetSpans.volume === 1 ? "" : "justify-center"}`}>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />Done ({metrics.deliveredShipments})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />Active ({metrics.activeShipments + metrics.pendingShipments})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#EF4444]" />Delay ({metrics.delayedShipments})</span>
                    </div>
                  </div>
                </div>

                {/* Ring 2: Freight Modes */}
                <div
                  className={
                    widgetSpans.volume === 1
                      ? "flex items-center gap-3 p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0"
                      : "flex flex-col items-center justify-center p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0 overflow-hidden"
                  }
                >
                  <div className={widgetSpans.volume === 1 ? "w-20 h-20 relative shrink-0" : "w-28 h-28 relative shrink-0"}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "FTL & Container", value: metrics.ftlCount },
                            { name: "LTL & Express", value: metrics.ltlExpCount },
                            { name: "Cold & Air", value: metrics.coldAirCount },
                          ]}
                          dataKey="value"
                          innerRadius="64%"
                          outerRadius="90%"
                          paddingAngle={4}
                          cornerRadius={4}
                        >
                          <Cell fill="#2563EB" />
                          <Cell fill="#10B981" />
                          <Cell fill="#F59E0B" />
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#141518",
                            borderColor: "#23252A",
                            color: "#FFFFFF",
                            fontSize: "11px",
                            borderRadius: "8px",
                          }}
                          itemStyle={{ color: "#FFFFFF" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-sm font-semibold text-[#172B4D] tabular-nums">
                        {metrics.totalShipments}
                      </span>
                    </div>
                  </div>
                  <div className={widgetSpans.volume === 1 ? "min-w-0 flex-1" : "mt-2 text-center min-w-0 w-full"}>
                    <div className="text-xs font-semibold text-[#172B4D] truncate">Freight Mix Ring</div>
                    <div className={`mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-[#6B7280] ${widgetSpans.volume === 1 ? "" : "justify-center"}`}>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />FTL ({metrics.ftlCount})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />LTL ({metrics.ltlExpCount})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />Cold ({metrics.coldAirCount})</span>
                    </div>
                  </div>
                </div>

                {/* Ring 3: Billing & Settlement */}
                <div
                  className={
                    widgetSpans.volume === 1
                      ? "flex items-center gap-3 p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0"
                      : "flex flex-col items-center justify-center p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] min-w-0 overflow-hidden"
                  }
                >
                  <div className={widgetSpans.volume === 1 ? "w-20 h-20 relative shrink-0" : "w-28 h-28 relative shrink-0"}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Paid", value: metrics.paidCount },
                            { name: "Partial", value: metrics.partialPaidCount },
                            { name: "Unpaid", value: metrics.unpaidCount },
                          ]}
                          dataKey="value"
                          innerRadius="64%"
                          outerRadius="90%"
                          paddingAngle={4}
                          cornerRadius={4}
                        >
                          <Cell fill="#10B981" />
                          <Cell fill="#FACC15" />
                          <Cell fill="#94A3B8" />
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#141518",
                            borderColor: "#23252A",
                            color: "#FFFFFF",
                            fontSize: "11px",
                            borderRadius: "8px",
                          }}
                          itemStyle={{ color: "#FFFFFF" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-sm font-semibold text-[#172B4D] tabular-nums">
                        {metrics.paidPct}%
                      </span>
                    </div>
                  </div>
                  <div className={widgetSpans.volume === 1 ? "min-w-0 flex-1" : "mt-2 text-center min-w-0 w-full"}>
                    <div className="text-xs font-semibold text-[#172B4D] truncate">Billing Ring</div>
                    <div className={`mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-[#6B7280] ${widgetSpans.volume === 1 ? "" : "justify-center"}`}>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />Paid ({metrics.paidCount})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#FACC15]" />Partial ({metrics.partialPaidCount})</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />Due ({metrics.unpaidCount})</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  {chartTab === "modes" ? (
                    <BarChart data={metrics.modeSeries} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} dy={6} />
                      <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#141518",
                          borderColor: "#23252A",
                          color: "#FFFFFF",
                          fontSize: "12px",
                          borderRadius: "10px",
                        }}
                        itemStyle={{ color: "#FFFFFF" }}
                      />
                      <Bar dataKey="value" name="Shipments" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  ) : (
                    <BarChart data={metrics.volumeSeries} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} dy={6} />
                      <YAxis tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#141518",
                          borderColor: "#23252A",
                          color: "#FFFFFF",
                          fontSize: "12px",
                          borderRadius: "10px",
                        }}
                        itemStyle={{ color: "#FFFFFF" }}
                      />
                      <Bar dataKey="revenue" name="Revenue (Lakhs)" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}

            {/* Bottom Mode Share Strip */}
            <div className={`grid gap-3 pt-3 border-t border-[#F3F4F6] text-xs ${widgetSpans.volume === 1 ? "grid-cols-1" : "grid-cols-3"}`}>
              {[
                { label: "FTL & Container", count: metrics.ftlCount, color: "bg-[#2563EB]" },
                { label: "LTL & Express", count: metrics.ltlExpCount, color: "bg-[#10B981]" },
                { label: "Cold Chain & Air", count: metrics.coldAirCount, color: "bg-[#F59E0B]" },
              ].map((item) => {
                const pct =
                  metrics.totalShipments > 0
                    ? Math.round((item.count / metrics.totalShipments) * 100)
                    : 0;
                return (
                  <div key={item.label} className="min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] text-[#6B7280] truncate">{item.label}</span>
                      <span className="font-semibold text-[#172B4D] tabular-nums shrink-0">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
        </DragResizeCard>

        <DragResizeCard span={widgetSpans.delivery} onSpanChange={(n) => setWidgetSpan("delivery", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("deliveryPerf")}
            subtitle="SLA adherence across completed deliveries"
          />
          <CardBody className="space-y-3 flex-1 flex flex-col justify-center">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[#6B7280]">{t("onTimeRate")}</span>
                <span className="text-2xl font-semibold text-[#065F46] tabular-nums">
                  {metrics.onTimePct}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#F3F4F6] rounded overflow-hidden">
                <div
                  className="h-full bg-[#059669]"
                  style={{ width: `${Math.min(100, Number(metrics.onTimePct))}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <div className="p-2.5 bg-white border border-[#E5E7EB] rounded-lg">
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    <span>On-Time</span>
                  </div>
                  <div className="mt-0.5 font-semibold text-[#172B4D] tabular-nums">
                    {formatNumber(metrics.onTimeCount)}
                  </div>
                </div>
                <div className="p-2.5 bg-white border border-[#E5E7EB] rounded-lg">
                  <div className="flex items-center gap-1.5 text-[#6B7280]">
                    <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                    <span>Active Delayed</span>
                  </div>
                  <div className="mt-0.5 font-semibold text-[#172B4D] tabular-nums">
                    {formatNumber(metrics.delayedShipments)}
                  </div>
                </div>
              </div>
          </CardBody>
        </Card>
        </DragResizeCard>

        <DragResizeCard span={widgetSpans.fleet} onSpanChange={(n) => setWidgetSpan("fleet", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("fleetOverview")}
            action={
              <Link href="/erp/fleet" className="text-xs text-[#2563EB] hover:underline">
                View Fleet
              </Link>
            }
          />
          <CardBody className="flex items-center gap-4 flex-1">
              <div className="w-24 h-24 shrink-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Available", value: metrics.availableVehicles },
                        { name: "In Transit", value: metrics.transitVehicles },
                        { name: "Maintenance", value: metrics.maintenanceVehicles },
                      ]}
                      dataKey="value"
                      innerRadius={29}
                      outerRadius={42}
                      paddingAngle={4}
                      cornerRadius={4}
                    >
                      <Cell fill="#10B981" />
                      <Cell fill="#2563EB" />
                      <Cell fill="#FACC15" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xs font-semibold text-[#172B4D] tabular-nums">
                    {metrics.fleetUtilization}%
                  </span>
                  <span className="text-[9px] text-[#6B7280] uppercase">Active</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs flex-1 min-w-0">
                <div className="p-2 border border-[#E5E7EB] rounded min-w-0">
                  <div className="text-[#6B7280] truncate">Total</div>
                  <div className="text-sm font-semibold text-[#172B4D] tabular-nums">
                    {metrics.totalVehicles}
                  </div>
                </div>
                <div className="p-2 border border-[#E5E7EB] rounded min-w-0">
                  <div className="text-[#6B7280] truncate">Available</div>
                  <div className="text-sm font-semibold text-[#065F46] tabular-nums">
                    {metrics.availableVehicles}
                  </div>
                </div>
                <div className="p-2 border border-[#E5E7EB] rounded min-w-0">
                  <div className="text-[#6B7280] truncate">In Transit</div>
                  <div className="text-sm font-semibold text-[#2563EB] tabular-nums">
                    {metrics.transitVehicles}
                  </div>
                </div>
                <div className="p-2 border border-[#E5E7EB] rounded min-w-0">
                  <div className="text-[#6B7280] truncate">Maint.</div>
                  <div className="text-sm font-semibold text-[#92400E] tabular-nums">
                    {metrics.maintenanceVehicles}
                  </div>
                </div>
              </div>
            </CardBody>
        </Card>
        </DragResizeCard>

        <DragResizeCard span={widgetSpans.status} onSpanChange={(n) => setWidgetSpan("status", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("statusBreakdown")}
            subtitle="Tabular distribution across lifecycle"
          />
          <CardBody className="p-0">
            <div className="divide-y divide-[#F3F4F6]">
              {metrics.statusCounts.map((row) => {
                const pct =
                  metrics.totalShipments > 0
                    ? Math.round((row.count / metrics.totalShipments) * 100)
                    : 0;
                const barColor =
                  row.status === "Delivered"
                    ? "bg-[#10B981]"
                    : row.status === "Delayed" || row.status === "Cancelled"
                      ? "bg-[#EF4444]"
                      : row.status === "Booked" || row.status === "At Warehouse"
                        ? "bg-[#F59E0B]"
                        : "bg-[#2563EB]";
                return (
                  <div
                    key={row.status}
                    className="flex items-center gap-3 px-4 py-2 text-xs"
                  >
                    <div className="w-28 shrink-0">
                      <Badge>{row.status}</Badge>
                    </div>
                    <div className="flex-1 h-2 bg-[#F3F4F6] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.max(2, pct)}%` }}
                      />
                    </div>
                    <div className="w-16 text-right font-semibold text-[#172B4D] tabular-nums shrink-0">
                      {formatNumber(row.count)}{" "}
                      <span className="text-[10px] font-normal text-[#6B7280]">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
        </DragResizeCard>

        <DragResizeCard span={widgetSpans.financial} onSpanChange={(n) => setWidgetSpan("financial", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("financialOverview")}
            subtitle="Revenue, approved expenses & net margin"
            action={
              <Link href="/erp/finance" className="text-xs text-[#2563EB] hover:underline">
                Ledger
              </Link>
            }
          />
          <CardBody className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between text-[11px] text-[#6B7280] mb-1">
                <span>Operating Cost Ratio</span>
                <span className="tabular-nums font-medium text-[#172B4D]">
                  {metrics.totalRevenue > 0
                    ? Math.round((metrics.totalExpenses / metrics.totalRevenue) * 100)
                    : 0}
                  % Expenses vs Margin
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#ECFDF5] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#EF4444]"
                  style={{
                    width: `${
                      metrics.totalRevenue > 0
                        ? Math.min(100, Math.round((metrics.totalExpenses / metrics.totalRevenue) * 100))
                        : 0
                    }%`,
                  }}
                />
                <div className="h-full bg-[#10B981] flex-1" />
              </div>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Gross Freight Revenue</span>
              <span className="font-semibold text-[#172B4D] tabular-nums">
                {formatINR(metrics.totalRevenue)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Approved Operating Expenses</span>
              <span className="font-semibold text-[#991B1B] tabular-nums">
                {formatINR(metrics.totalExpenses)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Outstanding Receivables</span>
              <span className="font-semibold text-[#92400E] tabular-nums">
                {formatINR(metrics.outstandingPayments)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 bg-[#F7F8FA] px-3 rounded-lg border border-[#E5E7EB]">
              <span className="font-semibold text-[#172B4D]">Estimated Net Margin</span>
              <span className="font-semibold text-[#065F46] tabular-nums">
                {formatINR(metrics.profitability)}
              </span>
            </div>
          </CardBody>
        </Card>
        </DragResizeCard>

        <DragResizeCard span={widgetSpans.alerts} onSpanChange={(n) => setWidgetSpan("alerts", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("operationalAlerts")}
            subtitle="Items requiring immediate review"
            action={
              <Link href="/erp/notifications" className="text-xs text-[#2563EB] hover:underline">
                All Alerts
              </Link>
            }
          />
          <CardBody className="space-y-2.5 text-xs">
            <Link
              href="/erp/shipments"
              className="flex items-center justify-between p-2.5 rounded-lg border border-[#E5E7EB] border-l-4 border-l-[#DC2626] bg-white hover:bg-[#F7F8FA] transition-colors"
            >
              <div>
                <div className="font-semibold text-[#172B4D]">Delayed Shipments</div>
                <div className="text-[11px] text-[#6B7280]">Consignments behind SLA</div>
              </div>
              <span className="text-sm font-semibold text-[#DC2626] tabular-nums">
                {metrics.delayedShipments}
              </span>
            </Link>

            <Link
              href="/erp/documents"
              className="flex items-center justify-between p-2.5 rounded-lg border border-[#E5E7EB] border-l-4 border-l-[#D97706] bg-white hover:bg-[#F7F8FA] transition-colors"
            >
              <div>
                <div className="font-semibold text-[#172B4D]">Expiring Compliance Docs</div>
                <div className="text-[11px] text-[#6B7280]">Insurance &amp; licences (&le; 30 days)</div>
              </div>
              <span className="text-sm font-semibold text-[#D97706] tabular-nums">
                {metrics.expiringDocsCount}
              </span>
            </Link>

            <Link
              href="/erp/fleet"
              className="flex items-center justify-between p-2.5 rounded border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#F3F4F6] transition-colors"
            >
              <div>
                <div className="font-semibold text-[#172B4D]">Vehicles Under Maintenance</div>
                <div className="text-[11px] text-[#6B7280]">Currently off-road in workshop</div>
              </div>
              <span className="text-sm font-semibold text-[#172B4D] tabular-nums">
                {metrics.maintenanceVehicles}
              </span>
            </Link>

            <Link
              href="/erp/invoicing"
              className="flex items-center justify-between p-2.5 rounded border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#F3F4F6] transition-colors"
            >
              <div>
                <div className="font-semibold text-[#172B4D]">Overdue Invoices &amp; Low Stock</div>
                <div className="text-[11px] text-[#6B7280]">
                  {metrics.overdueInvoices.length} overdue invoices · {metrics.lowStockProducts.length} low-stock SKUs
                </div>
              </div>
              <span className="text-sm font-semibold text-[#2563EB] tabular-nums">
                Review
              </span>
            </Link>
          </CardBody>
        </Card>
        </DragResizeCard>

        {/* E. Recent Shipments */}
        <DragResizeCard span={widgetSpans.recent} onSpanChange={(n) => setWidgetSpan("recent", n)}>
        <Card className="flex-1 flex flex-col">
          <CardHeader
            title={t("recentShipments")}
            subtitle="Latest consignments across all corridors"
            action={
              <Link href="/erp/shipments" className="text-xs text-[#2563EB] hover:underline">
                View All ({metrics.totalShipments})
              </Link>
            }
          />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Shipment ID
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Customer
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Origin
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Destination
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Status
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Assigned Vehicle
                </th>
                <th className="px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                  Expected Delivery
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {metrics.recentShipments.map((sh) => (
                <tr key={sh.id} className="hover:bg-[#F7F8FA]">
                  <td className="px-3.5 py-2 text-xs font-mono font-medium">
                    <Link
                      href={`/erp/shipments/${sh.id}`}
                      className="text-[#2563EB] hover:underline"
                    >
                      {sh.id}
                    </Link>
                  </td>
                  <td className="px-3.5 py-2 text-xs text-[#172B4D]">
                    {sh.customerName}
                  </td>
                  <td className="px-3.5 py-2 text-xs text-[#4B5563]">{sh.origin}</td>
                  <td className="px-3.5 py-2 text-xs text-[#4B5563]">
                    {sh.destination}
                  </td>
                  <td className="px-3.5 py-2 text-xs">
                    <Badge>{sh.status}</Badge>
                  </td>
                  <td className="px-3.5 py-2 text-xs font-mono text-[#4B5563]">
                    {sh.vehicleReg}
                  </td>
                  <td className="px-3.5 py-2 text-xs text-[#4B5563] tabular-nums">
                    {formatDate(sh.expectedDelivery)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      </DragResizeCard>
      </div>
    </div>
  );
}
