"use client";

import React, { useMemo, useState } from "react";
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

const CHART_COLORS = ["#2563EB", "#10B981", "#F59E0B", "#6366F1", "#0EA5E9", "#14B8A6"];
import { Download, Printer } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { exportToCSV, formatINR, formatNumber, triggerPrint } from "@/lib/utils";

const REPORT_TYPES = [
  "Shipment Performance",
  "Delivery Performance",
  "Fleet Utilization",
  "Driver Performance",
  "Revenue Report",
  "Expense Report",
  "Profitability Report",
  "Customer Report",
  "Inventory Report",
  "Warehouse Utilization",
  "Outstanding Payments",
  "Procurement Report",
] as const;

type ReportType = (typeof REPORT_TYPES)[number];

export default function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState<ReportType>("Shipment Performance");
  const [fromDate, setFromDate] = useState("2026-07-01");
  const [toDate, setToDate] = useState("2026-12-31");
  const [search, setSearch] = useState("");

  const shipments = useErpStore((s) => s.shipments);
  const vehicles = useErpStore((s) => s.vehicles);
  const drivers = useErpStore((s) => s.drivers);
  const customers = useErpStore((s) => s.customers);
  const products = useErpStore((s) => s.products);
  const warehouses = useErpStore((s) => s.warehouses);
  const invoices = useErpStore((s) => s.invoices);
  const expenses = useErpStore((s) => s.expenses);
  const purchaseOrders = useErpStore((s) => s.purchaseOrders);

  const reportData = useMemo(() => {
    const inRange = (d: string) => d >= fromDate && d <= toDate;
    const filteredShipments = shipments.filter((s) => inRange(s.bookingDate));
    const filteredExpenses = expenses.filter((e) => inRange(e.date) && e.status === "Approved");
    const filteredInvoices = invoices.filter((i) => inRange(i.issueDate) && i.status !== "Cancelled");

    let chartData: { name: string; value: number }[] = [];
    let columns: { key: string; label: string }[] = [];
    let rows: Record<string, string | number>[] = [];

    switch (selectedReport) {
      case "Shipment Performance": {
        const byType: Record<string, number> = {};
        filteredShipments.forEach((s) => {
          byType[s.shipmentType] = (byType[s.shipmentType] || 0) + 1;
        });
        chartData = Object.entries(byType).map(([name, value]) => ({ name, value }));
        columns = [
          { key: "id", label: "Shipment ID" },
          { key: "customerName", label: "Customer" },
          { key: "corridor", label: "Corridor" },
          { key: "shipmentType", label: "Type" },
          { key: "status", label: "Status" },
          { key: "totalAmount", label: "Amount (INR)" },
        ];
        rows = filteredShipments.slice(0, 60).map((s) => ({
          id: s.id,
          customerName: s.customerName,
          corridor: `${s.origin} → ${s.destination}`,
          shipmentType: s.shipmentType,
          status: s.status,
          totalAmount: s.totalAmount,
        }));
        break;
      }
      case "Delivery Performance": {
        const delivered = filteredShipments.filter((s) => s.status === "Delivered");
        const onTime = delivered.filter((s) => !s.actualDelivery || s.actualDelivery <= s.expectedDelivery).length;
        const late = delivered.length - onTime;
        const delayed = filteredShipments.filter((s) => s.status === "Delayed").length;
        chartData = [
          { name: "On-Time Delivered", value: onTime },
          { name: "Late Delivered", value: late },
          { name: "Active Delayed", value: delayed },
        ];
        columns = [
          { key: "id", label: "Shipment ID" },
          { key: "customerName", label: "Customer" },
          { key: "expectedDelivery", label: "Expected" },
          { key: "actualDelivery", label: "Actual" },
          { key: "status", label: "Status" },
        ];
        rows = filteredShipments.slice(0, 60).map((s) => ({
          id: s.id,
          customerName: s.customerName,
          expectedDelivery: s.expectedDelivery,
          actualDelivery: s.actualDelivery ?? "Pending",
          status: s.status,
        }));
        break;
      }
      case "Fleet Utilization": {
        const byStatus: Record<string, number> = {};
        vehicles.forEach((v) => {
          byStatus[v.status] = (byStatus[v.status] || 0) + 1;
        });
        chartData = Object.entries(byStatus).map(([name, value]) => ({ name, value }));
        columns = [
          { key: "reg", label: "Registration" },
          { key: "category", label: "Category" },
          { key: "mileage", label: "Mileage (km)" },
          { key: "driver", label: "Assigned Driver" },
          { key: "status", label: "Status" },
        ];
        rows = vehicles.map((v) => ({
          reg: v.registrationNumber,
          category: v.category,
          mileage: v.mileageKm,
          driver: v.assignedDriverName ?? "Unassigned",
          status: v.status,
        }));
        break;
      }
      case "Driver Performance": {
        chartData = drivers.slice(0, 10).map((d) => ({ name: d.fullName.split(" ")[0], value: d.deliveriesCompleted }));
        columns = [
          { key: "id", label: "Driver ID" },
          { key: "name", label: "Full Name" },
          { key: "deliveries", label: "Deliveries" },
          { key: "onTime", label: "On-Time %" },
          { key: "rating", label: "Rating" },
          { key: "status", label: "Status" },
        ];
        rows = drivers.map((d) => ({
          id: d.id,
          name: d.fullName,
          deliveries: d.deliveriesCompleted,
          onTime: `${d.onTimeRate}%`,
          rating: d.rating,
          status: d.employmentStatus,
        }));
        break;
      }
      case "Revenue Report": {
        const byMonth: Record<string, number> = {};
        filteredShipments.filter((s) => s.status !== "Cancelled").forEach((s) => {
          const m = s.bookingDate.slice(0, 7);
          byMonth[m] = (byMonth[m] || 0) + s.totalAmount;
        });
        chartData = Object.keys(byMonth).sort().map((m) => ({ name: m, value: byMonth[m] }));
        columns = [
          { key: "month", label: "Month" },
          { key: "revenue", label: "Gross Revenue (INR)" },
        ];
        rows = chartData.map((c) => ({ month: c.name, revenue: c.value }));
        break;
      }
      case "Expense Report": {
        const byCat: Record<string, number> = {};
        filteredExpenses.forEach((e) => {
          byCat[e.category] = (byCat[e.category] || 0) + e.amount;
        });
        chartData = Object.entries(byCat).map(([name, value]) => ({ name, value }));
        columns = [
          { key: "id", label: "Expense ID" },
          { key: "date", label: "Date" },
          { key: "category", label: "Category" },
          { key: "vendor", label: "Vendor" },
          { key: "amount", label: "Amount (INR)" },
        ];
        rows = filteredExpenses.slice(0, 60).map((e) => ({
          id: e.id,
          date: e.date,
          category: e.category,
          vendor: e.vendorName,
          amount: e.amount,
        }));
        break;
      }
      case "Profitability Report": {
        const rev = filteredShipments.filter((s) => s.status !== "Cancelled").reduce((s, x) => s + x.totalAmount, 0);
        const exp = filteredExpenses.reduce((s, x) => s + x.amount, 0);
        chartData = [
          { name: "Revenue", value: rev },
          { name: "Expenses", value: exp },
          { name: "Net Margin", value: rev - exp },
        ];
        columns = [
          { key: "metric", label: "Metric" },
          { key: "amount", label: "Amount (INR)" },
        ];
        rows = [
          { metric: "Gross Freight Revenue", amount: rev },
          { metric: "Approved Operating Expenses", amount: exp },
          { metric: "Net Operating Profitability", amount: rev - exp },
        ];
        break;
      }
      case "Customer Report": {
        const top = [...customers].sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, 10);
        chartData = top.map((c) => ({ name: c.name.split(" ")[0], value: c.totalRevenue }));
        columns = [
          { key: "id", label: "Customer ID" },
          { key: "name", label: "Company" },
          { key: "city", label: "City" },
          { key: "revenue", label: "Total Revenue (INR)" },
          { key: "outstanding", label: "Outstanding (INR)" },
        ];
        rows = customers.map((c) => ({
          id: c.id,
          name: c.name,
          city: c.city,
          revenue: c.totalRevenue,
          outstanding: c.outstandingBalance,
        }));
        break;
      }
      case "Inventory Report": {
        const byCat: Record<string, number> = {};
        products.forEach((p) => {
          byCat[p.category] = (byCat[p.category] || 0) + p.availableQty * p.unitCost;
        });
        chartData = Object.entries(byCat).map(([name, value]) => ({ name: name.split(" ")[0], value }));
        columns = [
          { key: "sku", label: "SKU" },
          { key: "name", label: "Product" },
          { key: "warehouse", label: "Warehouse" },
          { key: "qty", label: "Available Qty" },
          { key: "value", label: "Stock Value (INR)" },
        ];
        rows = products.map((p) => ({
          sku: p.sku,
          name: p.name,
          warehouse: p.warehouseName,
          qty: p.availableQty,
          value: p.availableQty * p.unitCost,
        }));
        break;
      }
      case "Warehouse Utilization": {
        chartData = warehouses.map((w) => ({
          name: w.city,
          value: Math.round((w.usedCapacitySqFt / w.totalCapacitySqFt) * 100),
        }));
        columns = [
          { key: "id", label: "WH ID" },
          { key: "name", label: "Warehouse" },
          { key: "total", label: "Total Sq.Ft" },
          { key: "used", label: "Used Sq.Ft" },
          { key: "util", label: "Utilization %" },
        ];
        rows = warehouses.map((w) => ({
          id: w.id,
          name: w.name,
          total: w.totalCapacitySqFt,
          used: w.usedCapacitySqFt,
          util: `${Math.round((w.usedCapacitySqFt / w.totalCapacitySqFt) * 100)}%`,
        }));
        break;
      }
      case "Outstanding Payments": {
        const unpaid = filteredInvoices.filter((i) => i.totalAmount - i.paidAmount > 0);
        chartData = unpaid.slice(0, 10).map((i) => ({ name: i.id, value: i.totalAmount - i.paidAmount }));
        columns = [
          { key: "id", label: "Invoice ID" },
          { key: "customer", label: "Customer" },
          { key: "dueDate", label: "Due Date" },
          { key: "balance", label: "Balance Due (INR)" },
          { key: "status", label: "Status" },
        ];
        rows = unpaid.map((i) => ({
          id: i.id,
          customer: i.customerName,
          dueDate: i.dueDate,
          balance: i.totalAmount - i.paidAmount,
          status: i.status,
        }));
        break;
      }
      case "Procurement Report": {
        const byStatus: Record<string, number> = {};
        purchaseOrders.forEach((p) => {
          byStatus[p.status] = (byStatus[p.status] || 0) + p.totalAmount;
        });
        chartData = Object.entries(byStatus).map(([name, value]) => ({ name, value }));
        columns = [
          { key: "id", label: "PO Number" },
          { key: "vendor", label: "Vendor" },
          { key: "date", label: "Order Date" },
          { key: "total", label: "Total (INR)" },
          { key: "status", label: "Status" },
        ];
        rows = purchaseOrders.map((p) => ({
          id: p.id,
          vendor: p.vendorName,
          date: p.orderDate,
          total: p.totalAmount,
          status: p.status,
        }));
        break;
      }
    }

    const q = search.trim().toLowerCase();
    const filteredRows = q
      ? rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)))
      : rows;

    return { chartData, columns, rows: filteredRows };
  }, [
    selectedReport,
    fromDate,
    toDate,
    search,
    shipments,
    vehicles,
    drivers,
    customers,
    products,
    warehouses,
    invoices,
    expenses,
    purchaseOrders,
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics"
        description="12 operational and financial reports dynamically calculated from live ERP state."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Reports & Analytics" }]}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                exportToCSV(
                  `logiflow-${selectedReport.toLowerCase().replace(/\s+/g, "-")}`,
                  reportData.rows,
                  reportData.columns
                )
              }
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
            <Button variant="primary" onClick={triggerPrint}>
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Report Selector */}
        <Card className="lg:col-span-1 no-print">
          <CardHeader title="Available Reports" subtitle="Select a report" />
          <div className="p-2 space-y-0.5">
            {REPORT_TYPES.map((rep) => (
              <button
                key={rep}
                type="button"
                onClick={() => setSelectedReport(rep)}
                className={`w-full text-left px-3 py-2 rounded text-xs transition-colors cursor-pointer ${
                  selectedReport === rep
                    ? "bg-[#EFF6FF] text-[#2563EB] font-semibold"
                    : "text-[#4B5563] hover:bg-[#F7F8FA] hover:text-[#172B4D]"
                }`}
              >
                {rep}
              </button>
            ))}
          </div>
        </Card>

        {/* Report Content */}
        <div className="lg:col-span-3 space-y-4 print-full">
          <Card className="no-print">
            <CardBody className="flex flex-wrap items-center gap-3 py-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#6B7280]">From:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="h-8 rounded border border-[#E5E7EB] px-2 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#6B7280]">To:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="h-8 rounded border border-[#E5E7EB] px-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter report rows..."
                className="h-8 flex-1 min-w-[180px] rounded border border-[#E5E7EB] px-2.5 text-xs"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={selectedReport} subtitle={`Showing ${reportData.rows.length} records`} />
            <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="md:col-span-2 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reportData.chartData} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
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
                        padding: "8px 12px",
                      }}
                      itemStyle={{ color: "#FFFFFF" }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={42}>
                      {reportData.chartData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col items-center justify-center p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB]">
                <div className="w-36 h-36 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={reportData.chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={60}
                        paddingAngle={3}
                        cornerRadius={4}
                      >
                        {reportData.chartData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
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
                      {reportData.chartData.length}
                    </span>
                    <span className="text-[10px] text-[#6B7280]">Segments</span>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap justify-center gap-x-2.5 gap-y-1 text-[10px] text-[#6B7280]">
                  {reportData.chartData.slice(0, 6).map((item, idx) => (
                    <span key={item.name} className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                    {reportData.columns.map((c) => (
                      <th key={c.key} className="px-3 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] text-xs">
                  {reportData.rows.slice(0, 50).map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F7F8FA]">
                      {reportData.columns.map((c) => {
                        const val = row[c.key];
                        const isCurrency = c.label.includes("INR");
                        return (
                          <td key={c.key} className="px-3 py-2 tabular-nums">
                            {isCurrency && typeof val === "number"
                              ? formatINR(val)
                              : typeof val === "number"
                                ? formatNumber(val)
                                : val}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
