"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatINR } from "@/lib/utils";
import type { Vendor, VendorCategory } from "@/types/erp";

export default function VendorsPage() {
  const vendors = useErpStore((s) => s.vendors);
  const addVendor = useErpStore((s) => s.addVendor);
  const deleteVendor = useErpStore((s) => s.deleteVendor);
  const addToast = useErpStore((s) => s.addToast);

  const [catFilter, setCatFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<VendorCategory>("Fuel");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("+91 98");
  const [email, setEmail] = useState("");
  const [gstin, setGstin] = useState("27AAACV1234K1Z5");
  const [city, setCity] = useState("Mumbai");
  const [state, setState] = useState("Maharashtra");

  const filtered = vendors.filter((v) => (catFilter === "ALL" ? true : v.category === catFilter));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `VND-${String(vendors.length + 1).padStart(3, "0")}`;
    addVendor({
      id,
      name,
      category,
      contactPerson,
      phone,
      email,
      gstin,
      city,
      state,
      outstandingAmount: 0,
      rating: 4.5,
      status: "Active",
    });
    addToast({ title: "Vendor Added", description: `${name} (${id})`, variant: "success" });
    setModalOpen(false);
    setName("");
  };

  const columns: ColumnDef<Vendor, unknown>[] = [
    { accessorKey: "id", header: "ID", cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span> },
    { accessorKey: "name", header: "Vendor Name", cell: ({ row }) => <span className="text-xs font-semibold">{row.original.name}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.category}</span> },
    { accessorKey: "contactPerson", header: "Contact", cell: ({ row }) => <span className="text-xs">{row.original.contactPerson} · {row.original.phone}</span> },
    { accessorKey: "city", header: "Location", cell: ({ row }) => <span className="text-xs">{row.original.city}, {row.original.state}</span> },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.rating} / 5.0</span> },
    { accessorKey: "outstandingAmount", header: "Payable", cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.outstandingAmount)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <button type="button" onClick={() => setDeleteTarget(row.original)} className="p-1 text-[#6B7280] hover:text-[#DC2626] cursor-pointer">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vendor Management"
        description="Fuel suppliers, fleet maintenance workshops, 3PL carriers, and packaging vendors."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Vendors" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add Vendor
          </Button>
        }
      />

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search vendor name, GSTIN, city..."
        exportFilename="logiflow-vendors"
        toolbarExtra={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs">
            <option value="ALL">All Categories</option>
            <option value="Fuel">Fuel</option>
            <option value="Fleet Maintenance">Fleet Maintenance</option>
            <option value="Packaging">Packaging</option>
            <option value="3PL Carrier">3PL Carrier</option>
            <option value="Warehouse Equipment">Warehouse Equipment</option>
            <option value="IT & Telematics">IT &amp; Telematics</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add New Vendor"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="vendor-form">Save Vendor</Button>
          </>
        }
      >
        <form id="vendor-form" onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Vendor Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value as VendorCategory)}>
              <option value="Fuel">Fuel</option>
              <option value="Fleet Maintenance">Fleet Maintenance</option>
              <option value="Packaging">Packaging</option>
              <option value="3PL Carrier">3PL Carrier</option>
              <option value="Warehouse Equipment">Warehouse Equipment</option>
              <option value="IT & Telematics">IT &amp; Telematics</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Contact Person" required>
            <Input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Phone" required>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Email" required>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="GSTIN" required>
            <Input value={gstin} onChange={(e) => setGstin(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="City" required>
            <Input value={city} onChange={(e) => setCity(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="State" required>
            <Input value={state} onChange={(e) => setState(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteVendor(deleteTarget.id);
            addToast({ title: "Vendor Removed", description: deleteTarget.name, variant: "warning" });
          }
        }}
        title="Delete Vendor"
        description={`Remove vendor ${deleteTarget?.name}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
