"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDateTime, formatINR, formatNumber } from "@/lib/utils";
import type { WarehouseActivity } from "@/types/erp";

export default function WarehouseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const warehouses = useErpStore((s) => s.warehouses);
  const products = useErpStore((s) => s.products);
  const addWarehouseActivity = useErpStore((s) => s.addWarehouseActivity);
  const addToast = useErpStore((s) => s.addToast);

  const wh = warehouses.find((w) => w.id === id);
  const whProducts = products.filter((p) => p.warehouseId === id);

  const [actOpen, setActOpen] = useState(false);
  const [actType, setActType] = useState<WarehouseActivity["type"]>("Receiving");
  const [actRef, setActRef] = useState("GRN-2026-901");
  const [actSku, setActSku] = useState(whProducts[0]?.sku ?? "SKU-1001");
  const [actQty, setActQty] = useState("50");

  if (!wh) {
    return (
      <div className="space-y-4">
        <PageHeader title="Warehouse Not Found" />
        <Link href="/erp/warehouses" className="text-xs text-[#2563EB] hover:underline">
          Back to Warehouses
        </Link>
      </div>
    );
  }

  const util = Math.round((wh.usedCapacitySqFt / wh.totalCapacitySqFt) * 100);

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    addWarehouseActivity(wh.id, {
      id: `WACT-${wh.activities.length + 100}`,
      timestamp: new Date().toISOString().slice(0, 19),
      type: actType,
      reference: actRef,
      sku: actSku,
      quantity: Number(actQty) || 1,
      operator: wh.manager,
    });
    addToast({ title: "Warehouse Activity Logged", description: `${actType} — ${actSku}`, variant: "success" });
    setActOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${wh.id} · ${wh.name}`}
        description={`${wh.location} · Manager: ${wh.manager}`}
        breadcrumbs={[
          { label: "LogiFlow ERP", href: "/erp" },
          { label: "Warehouses", href: "/erp/warehouses" },
          { label: wh.id },
        ]}
        actions={
          <Button variant="primary" onClick={() => setActOpen(true)}>
            Log Dock Operation
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Status" value={wh.status} />
        <KpiCard label="Capacity Used" value={`${util}%`} tone="info" />
        <KpiCard label="Available Sq.Ft" value={formatNumber(wh.totalCapacitySqFt - wh.usedCapacitySqFt)} tone="success" />
        <KpiCard label="Stored SKUs" value={whProducts.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Operational Activity Log" subtitle="Receiving, Putaway, Picking, Packing & Dispatch" />
          <CardBody className="p-0">
            <div className="divide-y divide-[#E5E7EB]">
              {wh.activities.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6B7280]">No recent dock operations logged.</div>
              ) : (
                wh.activities.map((a) => (
                  <div key={a.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge>{a.type}</Badge>
                        <span className="font-mono font-medium">{a.sku}</span>
                        <span className="text-[#6B7280]">Ref: {a.reference}</span>
                      </div>
                      <div className="text-[11px] text-[#6B7280] mt-0.5">
                        Operator: {a.operator} · {formatDateTime(a.timestamp)}
                      </div>
                    </div>
                    <span className="font-semibold tabular-nums">{a.quantity} units</span>
                  </div>
                ))
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Warehouse Inventory"
            action={
              <Link href="/erp/inventory" className="text-xs text-[#2563EB] hover:underline">
                Manage Inventory
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                  <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">SKU</th>
                  <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Product</th>
                  <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Available</th>
                  <th className="px-3 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {whProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-mono">{p.sku}</td>
                    <td className="px-3 py-2 max-w-[180px] truncate">{p.name}</td>
                    <td className="px-3 py-2 tabular-nums">
                      {p.availableQty} {p.unit}
                    </td>
                    <td className="px-3 py-2 tabular-nums">{formatINR(p.availableQty * p.unitCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Modal
        open={actOpen}
        onClose={() => setActOpen(false)}
        title="Log Warehouse Operation"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setActOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="wh-act-form">Record Operation</Button>
          </>
        }
      >
        <form id="wh-act-form" onSubmit={handleLogActivity} className="space-y-3">
          <FieldWrapper label="Operation Type" required>
            <Select value={actType} onChange={(e) => setActType(e.target.value as WarehouseActivity["type"])}>
              <option value="Receiving">Receiving</option>
              <option value="Putaway">Putaway</option>
              <option value="Picking">Picking</option>
              <option value="Packing">Packing</option>
              <option value="Dispatch">Dispatch</option>
              <option value="Transfer">Transfer</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Reference No." required>
            <Input value={actRef} onChange={(e) => setActRef(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="SKU" required>
            <Input value={actSku} onChange={(e) => setActSku(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Quantity" required>
            <Input type="number" value={actQty} onChange={(e) => setActQty(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
