"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeftRight, Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import type { Product, StockMovement, StockMovementType } from "@/types/erp";

export default function InventoryPage() {
  const products = useErpStore((s) => s.products);
  const stockMovements = useErpStore((s) => s.stockMovements);
  const warehouses = useErpStore((s) => s.warehouses);
  const addProduct = useErpStore((s) => s.addProduct);
  const performStockOperation = useErpStore((s) => s.performStockOperation);
  const addToast = useErpStore((s) => s.addToast);

  const [tab, setTab] = useState("catalogue");
  const [whFilter, setWhFilter] = useState("ALL");
  const [lowOnly, setLowOnly] = useState(false);
  const [opModal, setOpModal] = useState(false);
  const [addModal, setAddModal] = useState(false);

  const [opProductId, setOpProductId] = useState(products[0]?.id ?? "");
  const [opType, setOpType] = useState<StockMovementType>("Stock In");
  const [opQty, setOpQty] = useState("25");
  const [opRef, setOpRef] = useState("GRN-2026-880");
  const [opNotes, setOpNotes] = useState("Verified at dock");

  const [newSku, setNewSku] = useState("");
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState("Automotive Parts");
  const [newWh, setNewWh] = useState(warehouses[0]?.id ?? "WH-01");
  const [newQty, setNewQty] = useState("100");
  const [newMin, setNewMin] = useState("25");
  const [newCost, setNewCost] = useState("1800");

  const stats = useMemo(() => {
    const totalValue = products.reduce((s, p) => s + p.availableQty * p.unitCost, 0);
    const lowStock = products.filter((p) => p.availableQty < p.minStock).length;
    const totalUnits = products.reduce((s, p) => s + p.availableQty, 0);
    return { count: products.length, totalValue, lowStock, totalUnits };
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (whFilter !== "ALL" && p.warehouseId !== whFilter) return false;
      if (lowOnly && p.availableQty >= p.minStock) return false;
      return true;
    });
  }, [products, whFilter, lowOnly]);

  const handleStockOp = (e: React.FormEvent) => {
    e.preventDefault();
    performStockOperation({
      productId: opProductId,
      type: opType,
      quantity: Number(opQty) || 0,
      reference: opRef,
      notes: opNotes,
    });
    addToast({
      title: "Inventory Updated",
      description: `${opType} of ${opQty} units recorded.`,
      variant: "success",
    });
    setOpModal(false);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const wh = warehouses.find((w) => w.id === newWh);
    const id = `PRD-${String(products.length + 1).padStart(3, "0")}`;
    addProduct({
      id,
      sku: newSku || `SKU-${1001 + products.length}`,
      name: newName,
      category: newCat,
      description: "Enterprise logistics SKU",
      unit: "Units",
      availableQty: Number(newQty) || 0,
      reservedQty: 0,
      minStock: Number(newMin) || 20,
      warehouseId: newWh,
      warehouseName: wh?.name ?? "Mumbai Hub",
      unitCost: Number(newCost) || 500,
      batchNumber: `BCH-2026-${products.length + 101}`,
      lastUpdated: "2026-12-30",
    });
    addToast({ title: "Product Added", description: `${newName} added to catalogue.`, variant: "success" });
    setAddModal(false);
    setNewName("");
    setNewSku("");
  };

  const productCols: ColumnDef<Product, unknown>[] = [
    {
      accessorKey: "sku",
      header: "SKU / Batch",
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[#172B4D]">{row.original.sku}</div>
          <div className="font-mono text-[10px] text-[#6B7280]">{row.original.batchNumber}</div>
        </div>
      ),
    },
    {
      accessorKey: "name",
      header: "Product Name",
      cell: ({ row }) => (
        <div>
          <div className="text-xs font-medium text-[#172B4D]">{row.original.name}</div>
          <div className="text-[11px] text-[#6B7280]">{row.original.category}</div>
        </div>
      ),
    },
    {
      accessorKey: "warehouseName",
      header: "Warehouse",
      cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.warehouseName}</span>,
    },
    {
      accessorKey: "availableQty",
      header: "Available / Min",
      cell: ({ row }) => {
        const isLow = row.original.availableQty < row.original.minStock;
        return (
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className={isLow ? "font-semibold text-[#991B1B]" : "font-medium"}>
              {row.original.availableQty} {row.original.unit}
            </span>
            {isLow && <Badge variant="warning">Low Stock</Badge>}
          </div>
        );
      },
    },
    {
      accessorKey: "reservedQty",
      header: "Reserved",
      cell: ({ row }) => <span className="text-xs tabular-nums text-[#6B7280]">{row.original.reservedQty}</span>,
    },
    {
      accessorKey: "unitCost",
      header: "Unit Cost",
      cell: ({ row }) => <span className="text-xs tabular-nums">{formatINR(row.original.unitCost)}</span>,
    },
    {
      id: "totalVal",
      header: "Total Value",
      cell: ({ row }) => (
        <span className="text-xs font-medium tabular-nums">
          {formatINR(row.original.availableQty * row.original.unitCost)}
        </span>
      ),
    },
  ];

  const movementCols: ColumnDef<StockMovement, unknown>[] = [
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.date)}</span>,
    },
    {
      accessorKey: "sku",
      header: "SKU",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.sku}</span>,
    },
    {
      accessorKey: "productName",
      header: "Product",
      cell: ({ row }) => <span className="text-xs">{row.original.productName}</span>,
    },
    {
      accessorKey: "type",
      header: "Operation",
      cell: ({ row }) => <Badge>{row.original.type}</Badge>,
    },
    {
      accessorKey: "quantity",
      header: "Quantity",
      cell: ({ row }) => <span className="text-xs font-semibold tabular-nums">{row.original.quantity}</span>,
    },
    {
      accessorKey: "warehouseName",
      header: "Warehouse",
      cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.warehouseName}</span>,
    },
    {
      accessorKey: "reference",
      header: "Reference",
      cell: ({ row }) => <span className="font-mono text-xs text-[#6B7280]">{row.original.reference}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory Management"
        description="Product catalogue, batch tracking, stock movements, and automated low-stock alerts."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Inventory" }]}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpModal(true)}>
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Stock Operation
            </Button>
            <Button variant="primary" onClick={() => setAddModal(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add SKU
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total SKUs" value={stats.count} />
        <KpiCard label="Available Units" value={formatNumber(stats.totalUnits)} />
        <KpiCard label="Total Stock Value" value={formatINR(stats.totalValue)} tone="info" />
        <KpiCard label="Low Stock Alerts" value={stats.lowStock} tone="danger" subtext="Below minimum threshold" />
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "catalogue", label: "Product Catalogue", count: filteredProducts.length },
          { id: "movements", label: "Stock Movement History", count: stockMovements.length },
        ]}
      />

      {tab === "catalogue" ? (
        <DataTable
          data={filteredProducts as unknown as Record<string, unknown>[]}
          columns={productCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search SKU, product name, batch..."
          exportFilename="logiflow-inventory"
          toolbarExtra={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={whFilter}
                onChange={(e) => setWhFilter(e.target.value)}
                className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs"
              >
                <option value="ALL">All Warehouses</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowOnly}
                  onChange={(e) => setLowOnly(e.target.checked)}
                />
                Low Stock Only
              </label>
            </div>
          }
        />
      ) : (
        <DataTable
          data={stockMovements as unknown as Record<string, unknown>[]}
          columns={movementCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search SKU, reference, warehouse..."
          exportFilename="logiflow-stock-movements"
        />
      )}

      <Modal
        open={opModal}
        onClose={() => setOpModal(false)}
        title="Perform Stock Operation"
        subtitle="Automatically updates inventory balance and records movement history."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="stock-op-form">Execute Operation</Button>
          </>
        }
      >
        <form id="stock-op-form" onSubmit={handleStockOp} className="space-y-3">
          <FieldWrapper label="Select Product / SKU" required>
            <Select value={opProductId} onChange={(e) => setOpProductId(e.target.value)}>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name} (Avail: {p.availableQty})
                </option>
              ))}
            </Select>
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Operation Type" required>
              <Select value={opType} onChange={(e) => setOpType(e.target.value as StockMovementType)}>
                <option value="Stock In">Stock In (+)</option>
                <option value="Stock Out">Stock Out (-)</option>
                <option value="Transfer">Transfer (-)</option>
                <option value="Adjustment">Adjustment (Set Qty)</option>
              </Select>
            </FieldWrapper>
            <FieldWrapper label="Quantity" required>
              <Input type="number" min={1} value={opQty} onChange={(e) => setOpQty(e.target.value)} required />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Reference Number" required>
            <Input value={opRef} onChange={(e) => setOpRef(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Notes">
            <Input value={opNotes} onChange={(e) => setOpNotes(e.target.value)} />
          </FieldWrapper>
        </form>
      </Modal>

      <Modal
        open={addModal}
        onClose={() => setAddModal(false)}
        title="Add New Product SKU"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="add-sku-form">Add Product</Button>
          </>
        }
      >
        <form id="add-sku-form" onSubmit={handleAddProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="SKU Code" required>
            <Input value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="SKU-1105" required />
          </FieldWrapper>
          <FieldWrapper label="Category" required>
            <Input value={newCat} onChange={(e) => setNewCat(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Product Name" required className="sm:col-span-2">
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Warehouse" required className="sm:col-span-2">
            <Select value={newWh} onChange={(e) => setNewWh(e.target.value)}>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Initial Qty" required>
            <Input type="number" value={newQty} onChange={(e) => setNewQty(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Min Stock" required>
            <Input type="number" value={newMin} onChange={(e) => setNewMin(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Unit Cost (INR)" required>
            <Input type="number" value={newCost} onChange={(e) => setNewCost(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
