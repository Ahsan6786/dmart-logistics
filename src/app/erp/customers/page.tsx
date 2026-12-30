"use client";

import React, { useMemo, useState } from "react";
import { Plus, Eye, Edit2, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal, ConfirmDialog } from "@/components/ui/Modal";
import { FieldWrapper, Input, Textarea } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { Customer } from "@/types/erp";

export default function CustomersPage() {
  const customers = useErpStore((s) => s.customers);
  const shipments = useErpStore((s) => s.shipments);
  const orders = useErpStore((s) => s.orders);
  const addCustomer = useErpStore((s) => s.addCustomer);
  const updateCustomer = useErpStore((s) => s.updateCustomer);
  const deleteCustomer = useErpStore((s) => s.deleteCustomer);
  const addToast = useErpStore((s) => s.addToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [profileTarget, setProfileTarget] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Manufacturing");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gstin, setGstin] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [state, setState] = useState("Maharashtra");
  const [billingAddress, setBillingAddress] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [creditLimit, setCreditLimit] = useState("1500000");
  const [notes, setNotes] = useState("");

  const stats = useMemo(() => {
    const totalRev = customers.reduce((s, c) => s + c.totalRevenue, 0);
    const totalOut = customers.reduce((s, c) => s + c.outstandingBalance, 0);
    return {
      count: customers.length,
      active: customers.filter((c) => c.status === "Active").length,
      totalRev,
      totalOut,
    };
  }, [customers]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setIndustry("Automotive");
    setContactPerson("");
    setPhone("+91 98");
    setEmail("");
    setGstin("27AABCS1234B1Z5");
    setCity("Mumbai");
    setState("Maharashtra");
    setBillingAddress("");
    setShippingAddress("");
    setCreditLimit("1500000");
    setNotes("");
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setName(c.name);
    setIndustry(c.industry);
    setContactPerson(c.contactPerson);
    setPhone(c.phone);
    setEmail(c.email);
    setGstin(c.gstin);
    setCity(c.city);
    setState(c.state);
    setBillingAddress(c.billingAddress);
    setShippingAddress(c.shippingAddress);
    setCreditLimit(String(c.creditLimit));
    setNotes(c.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateCustomer(editing.id, {
        name,
        industry,
        contactPerson,
        phone,
        email,
        gstin,
        city,
        state,
        billingAddress,
        shippingAddress,
        creditLimit: Number(creditLimit) || 1000000,
        notes,
      });
      addToast({ title: "Customer Updated", description: name, variant: "success" });
    } else {
      const id = `CUS-${String(customers.length + 1).padStart(3, "0")}`;
      addCustomer({
        id,
        name,
        industry,
        contactPerson,
        phone,
        email,
        gstin,
        billingAddress,
        shippingAddress: shippingAddress || billingAddress,
        city,
        state,
        creditLimit: Number(creditLimit) || 1000000,
        totalRevenue: 0,
        outstandingBalance: 0,
        status: "Active",
        notes,
      });
      addToast({ title: "Customer Created", description: `${name} (${id})`, variant: "success" });
    }
    setModalOpen(false);
  };

  const columns: ColumnDef<Customer, unknown>[] = [
    {
      accessorKey: "id",
      header: "ID",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span>,
    },
    {
      accessorKey: "name",
      header: "Customer Name",
      cell: ({ row }) => (
        <div>
          <div className="text-xs font-semibold text-[#172B4D]">{row.original.name}</div>
          <div className="text-[11px] text-[#6B7280]">{row.original.industry}</div>
        </div>
      ),
    },
    {
      accessorKey: "city",
      header: "City / GSTIN",
      cell: ({ row }) => (
        <div className="text-xs">
          <div>{row.original.city}, {row.original.state}</div>
          <div className="font-mono text-[10px] text-[#6B7280]">{row.original.gstin}</div>
        </div>
      ),
    },
    {
      accessorKey: "contactPerson",
      header: "Primary Contact",
      cell: ({ row }) => (
        <div className="text-xs">
          <div>{row.original.contactPerson}</div>
          <div className="text-[11px] text-[#6B7280]">{row.original.phone}</div>
        </div>
      ),
    },
    {
      accessorKey: "totalRevenue",
      header: "Total Revenue",
      cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.totalRevenue)}</span>,
    },
    {
      accessorKey: "outstandingBalance",
      header: "Outstanding",
      cell: ({ row }) => (
        <span className={`text-xs font-medium tabular-nums ${row.original.outstandingBalance > 0 ? "text-[#92400E]" : "text-[#4B5563]"}`}>
          {formatINR(row.original.outstandingBalance)}
        </span>
      ),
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
          <button type="button" onClick={() => setProfileTarget(row.original)} className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer" title="Profile">
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => openEdit(row.original)} className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer" title="Edit">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={() => setDeleteTarget(row.original)} className="p-1 text-[#4B5563] hover:text-[#DC2626] cursor-pointer" title="Delete">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const profileShipments = profileTarget
    ? shipments.filter((s) => s.customerId === profileTarget.id).slice(0, 8)
    : [];
  const profileOrders = profileTarget
    ? orders.filter((o) => o.customerId === profileTarget.id).slice(0, 5)
    : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Management (CRM)"
        description="Enterprise client directory, GSTIN billing profiles, credit limits, and shipment history."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Customers" }]}
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Customer
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Customers" value={stats.count} />
        <KpiCard label="Active Accounts" value={stats.active} tone="success" />
        <KpiCard label="Cumulative Revenue" value={formatINR(stats.totalRev)} tone="info" />
        <KpiCard label="Total Outstanding" value={formatINR(stats.totalOut)} tone="warning" />
      </div>

      <DataTable
        data={customers as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search customer name, GSTIN, city..."
        exportFilename="logiflow-customers"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Add Enterprise Customer"}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="customer-form">Save Customer</Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Company Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Industry" required>
            <Input value={industry} onChange={(e) => setIndustry(e.target.value)} required />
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
          <FieldWrapper label="Billing Address" required className="sm:col-span-2">
            <Input value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Shipping Address" className="sm:col-span-2">
            <Input value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Credit Limit (INR)" required>
            <Input type="number" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Notes" className="sm:col-span-2">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FieldWrapper>
        </form>
      </Modal>

      <Modal
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        title={profileTarget?.name ?? "Customer Profile"}
        subtitle={`${profileTarget?.id} · GSTIN: ${profileTarget?.gstin}`}
        size="lg"
      >
        {profileTarget && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-2.5 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                <div className="text-[#6B7280]">Total Revenue</div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">{formatINR(profileTarget.totalRevenue)}</div>
              </div>
              <div className="p-2.5 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                <div className="text-[#6B7280]">Outstanding</div>
                <div className="text-sm font-semibold tabular-nums text-[#92400E] mt-0.5">{formatINR(profileTarget.outstandingBalance)}</div>
              </div>
              <div className="p-2.5 bg-[#F7F8FA] border border-[#E5E7EB] rounded">
                <div className="text-[#6B7280]">Credit Limit</div>
                <div className="text-sm font-semibold tabular-nums mt-0.5">{formatINR(profileTarget.creditLimit)}</div>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-[#172B4D] mb-2">Recent Shipments ({profileShipments.length})</h4>
              <div className="border border-[#E5E7EB] rounded divide-y divide-[#E5E7EB]">
                {profileShipments.length === 0 ? (
                  <div className="p-3 text-[#6B7280]">No shipments yet.</div>
                ) : (
                  profileShipments.map((s) => (
                    <div key={s.id} className="px-3 py-2 flex justify-between">
                      <span className="font-mono">{s.id} · {s.origin} → {s.destination}</span>
                      <Badge>{s.status}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-[#172B4D] mb-2">Recent Orders ({profileOrders.length})</h4>
              <div className="border border-[#E5E7EB] rounded divide-y divide-[#E5E7EB]">
                {profileOrders.length === 0 ? (
                  <div className="p-3 text-[#6B7280]">No orders yet.</div>
                ) : (
                  profileOrders.map((o) => (
                    <div key={o.id} className="px-3 py-2 flex justify-between">
                      <span className="font-mono">{o.id} ({o.orderType}) · {formatDate(o.orderDate)}</span>
                      <span className="tabular-nums font-medium">{formatINR(o.totalAmount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteCustomer(deleteTarget.id);
            addToast({ title: "Customer Deleted", description: deleteTarget.name, variant: "warning" });
          }
        }}
        title="Delete Customer"
        description={`Remove customer ${deleteTarget?.name}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
