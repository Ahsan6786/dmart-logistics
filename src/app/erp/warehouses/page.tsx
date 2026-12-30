"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatNumber } from "@/lib/utils";
import type { WarehouseStatus } from "@/types/erp";

export default function WarehousesPage() {
  const warehouses = useErpStore((s) => s.warehouses);
  const products = useErpStore((s) => s.products);
  const addWarehouse = useErpStore((s) => s.addWarehouse);
  const addToast = useErpStore((s) => s.addToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("Pune");
  const [state, setState] = useState("Maharashtra");
  const [location, setLocation] = useState("Chakan Industrial Area");
  const [manager, setManager] = useState("Ramesh Kulkarni");
  const [totalCap, setTotalCap] = useState("100000");
  const [dockCount, setDockCount] = useState("12");
  const [status, setStatus] = useState<WarehouseStatus>("Active");

  const stats = useMemo(() => {
    const totalSqFt = warehouses.reduce((s, w) => s + w.totalCapacitySqFt, 0);
    const usedSqFt = warehouses.reduce((s, w) => s + w.usedCapacitySqFt, 0);
    const util = totalSqFt > 0 ? Math.round((usedSqFt / totalSqFt) * 100) : 0;
    return {
      count: warehouses.length,
      totalSqFt,
      usedSqFt,
      availableSqFt: totalSqFt - usedSqFt,
      util,
    };
  }, [warehouses]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `WH-${String(warehouses.length + 1).padStart(2, "0")}`;
    addWarehouse({
      id,
      name,
      location,
      city,
      state,
      manager,
      totalCapacitySqFt: Number(totalCap) || 80000,
      usedCapacitySqFt: 0,
      status,
      dockCount: Number(dockCount) || 10,
      lastAuditDate: "2026-12-30",
      activities: [],
    });
    addToast({ title: "Warehouse Added", description: `${name} (${id})`, variant: "success" });
    setModalOpen(false);
    setName("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Warehouse Management"
        description="Regional fulfillment centers, capacity utilization, dock operations, and stock transfers."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Warehouse Management" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add Warehouse
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Warehouses" value={stats.count} />
        <KpiCard label="Total Capacity" value={`${formatNumber(stats.totalSqFt)} sq.ft`} />
        <KpiCard label="Available Capacity" value={`${formatNumber(stats.availableSqFt)} sq.ft`} tone="success" />
        <KpiCard label="Network Utilization" value={`${stats.util}%`} tone="info" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {warehouses.map((wh) => {
          const pct = Math.round((wh.usedCapacitySqFt / wh.totalCapacitySqFt) * 100);
          const skuCount = products.filter((p) => p.warehouseId === wh.id).length;
          return (
            <Card key={wh.id}>
              <CardHeader
                title={`${wh.id} · ${wh.name}`}
                subtitle={`${wh.city}, ${wh.state} · Manager: ${wh.manager}`}
                action={<Badge>{wh.status}</Badge>}
              />
              <CardBody className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#6B7280]">Space Utilization</span>
                    <span className="font-semibold tabular-nums text-[#172B4D]">
                      {pct}% ({formatNumber(wh.usedCapacitySqFt)} / {formatNumber(wh.totalCapacitySqFt)} sq.ft)
                    </span>
                  </div>
                  <div className="h-2 bg-[#F3F4F6] rounded overflow-hidden">
                    <div
                      className={`h-full ${pct > 85 ? "bg-[#D97706]" : "bg-[#2563EB]"}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="p-2 bg-[#F7F8FA] border border-[#E5E7EB] rounded min-w-0 overflow-hidden">
                    <div className="text-[#6B7280] truncate">Loading Docks</div>
                    <div className="font-semibold tabular-nums truncate">{wh.dockCount}</div>
                  </div>
                  <div className="p-2 bg-[#F7F8FA] border border-[#E5E7EB] rounded min-w-0 overflow-hidden">
                    <div className="text-[#6B7280] truncate">Active SKUs</div>
                    <div className="font-semibold tabular-nums truncate">{skuCount}</div>
                  </div>
                  <div className="p-2 bg-[#F7F8FA] border border-[#E5E7EB] rounded min-w-0 overflow-hidden">
                    <div className="text-[#6B7280] truncate">Last Audit</div>
                    <div className="font-semibold tabular-nums truncate">{formatDate(wh.lastAuditDate)}</div>
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <Link href={`/erp/warehouses/${wh.id}`}>
                    <Button variant="secondary" size="sm">
                      Open Warehouse Console
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Warehouse Location"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="wh-form">Save Warehouse</Button>
          </>
        }
      >
        <form id="wh-form" onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Warehouse Name" required className="sm:col-span-2">
            <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Nagpur MIHAN Hub" />
          </FieldWrapper>
          <FieldWrapper label="City" required>
            <Input value={city} onChange={(e) => setCity(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="State" required>
            <Input value={state} onChange={(e) => setState(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Address / Zone" required className="sm:col-span-2">
            <Input value={location} onChange={(e) => setLocation(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Facility Manager" required>
            <Input value={manager} onChange={(e) => setManager(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Total Capacity (sq.ft)" required>
            <Input type="number" value={totalCap} onChange={(e) => setTotalCap(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Loading Docks" required>
            <Input type="number" value={dockCount} onChange={(e) => setDockCount(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Status" required>
            <Select value={status} onChange={(e) => setStatus(e.target.value as WarehouseStatus)}>
              <option value="Active">Active</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Full">Full</option>
            </Select>
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
