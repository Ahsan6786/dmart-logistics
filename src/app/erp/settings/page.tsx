"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import type { UserRole } from "@/types/erp";

const ROLES: UserRole[] = [
  "Super Admin",
  "Operations Manager",
  "Fleet Manager",
  "Warehouse Manager",
  "Finance Manager",
  "HR Manager",
  "Dispatcher",
  "Customer Service",
];

const PERMISSION_MATRIX: { module: string; roles: Record<UserRole, string> }[] = [
  {
    module: "Shipments & Orders",
    roles: {
      "Super Admin": "Full",
      "Operations Manager": "Full",
      "Fleet Manager": "Read",
      "Warehouse Manager": "Read",
      "Finance Manager": "Read",
      "HR Manager": "None",
      Dispatcher: "Edit",
      "Customer Service": "Create/Read",
    },
  },
  {
    module: "Fleet & Drivers",
    roles: {
      "Super Admin": "Full",
      "Operations Manager": "Read",
      "Fleet Manager": "Full",
      "Warehouse Manager": "None",
      "Finance Manager": "Read",
      "HR Manager": "Read",
      Dispatcher: "Assign",
      "Customer Service": "None",
    },
  },
  {
    module: "Warehouse & Inventory",
    roles: {
      "Super Admin": "Full",
      "Operations Manager": "Read",
      "Fleet Manager": "None",
      "Warehouse Manager": "Full",
      "Finance Manager": "Read",
      "HR Manager": "None",
      Dispatcher: "Read",
      "Customer Service": "Read",
    },
  },
  {
    module: "Finance, Invoicing & Expenses",
    roles: {
      "Super Admin": "Full",
      "Operations Manager": "Read",
      "Fleet Manager": "Submit Exp",
      "Warehouse Manager": "Submit Exp",
      "Finance Manager": "Full",
      "HR Manager": "Payroll",
      Dispatcher: "None",
      "Customer Service": "Read",
    },
  },
  {
    module: "Human Resources",
    roles: {
      "Super Admin": "Full",
      "Operations Manager": "Read",
      "Fleet Manager": "Read",
      "Warehouse Manager": "Read",
      "Finance Manager": "Payroll",
      "HR Manager": "Full",
      Dispatcher: "None",
      "Customer Service": "None",
    },
  },
];

export default function SettingsPage() {
  const settings = useErpStore((s) => s.settings);
  const updateSettings = useErpStore((s) => s.updateSettings);
  const setActiveRole = useErpStore((s) => s.setActiveRole);
  const resetDemoData = useErpStore((s) => s.resetDemoData);
  const addToast = useErpStore((s) => s.addToast);

  const [tab, setTab] = useState("company");
  const [resetOpen, setResetOpen] = useState(false);

  const [companyName, setCompanyName] = useState(settings.companyName);
  const [gstin, setGstin] = useState(settings.gstin);
  const [pan, setPan] = useState(settings.pan);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [gstRate, setGstRate] = useState(String(settings.gstRate));

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName,
      gstin,
      pan,
      address,
      phone,
      email,
      gstRate: Number(gstRate) || 18,
    });
    addToast({ title: "Settings Saved", description: "Company and tax configuration updated.", variant: "success" });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Settings"
        description="Company profile, regional branches, simulated RBAC roles, tax configuration, and demo data reset."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Settings" }]}
        actions={
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Dataset
          </Button>
        }
      />

      <div className="px-4 py-2.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-md text-xs text-[#92400E]">
        <strong>Demo-Only Security Notice:</strong> Role selection and permission matrices below are frontend-only simulations for demonstration purposes, not server-enforced access control.
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "company", label: "Company & Tax" },
          { id: "branches", label: "Branches", count: settings.branches.length },
          { id: "users", label: "Users & Roles", count: settings.users.length },
          { id: "preferences", label: "Preferences" },
        ]}
      />

      {tab === "company" && (
        <Card>
          <CardHeader title="Company Profile & GST Configuration" />
          <CardBody>
            <form onSubmit={handleSaveCompany} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
              <FieldWrapper label="Company Legal Name" required>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="GSTIN" required>
                <Input value={gstin} onChange={(e) => setGstin(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="PAN" required>
                <Input value={pan} onChange={(e) => setPan(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Default GST Rate (%)" required>
                <Input type="number" value={gstRate} onChange={(e) => setGstRate(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Corporate Phone" required>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Corporate Email" required>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </FieldWrapper>
              <FieldWrapper label="Registered Address" required className="sm:col-span-2">
                <Input value={address} onChange={(e) => setAddress(e.target.value)} required />
              </FieldWrapper>
              <div className="sm:col-span-2 flex justify-end">
                <Button variant="primary" type="submit">Save Company Settings</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {tab === "branches" && (
        <Card>
          <CardHeader title="Regional Branches" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Code</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Branch Name</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">City</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Manager</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {settings.branches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-2.5 font-mono font-medium">{b.code}</td>
                    <td className="px-4 py-2.5 font-medium">{b.name}</td>
                    <td className="px-4 py-2.5">{b.city}</td>
                    <td className="px-4 py-2.5">{b.manager}</td>
                    <td className="px-4 py-2.5"><Badge variant={b.active ? "success" : "neutral"}>{b.active ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Simulated Active Role"
              subtitle="Switch active role to preview RBAC permissions"
            />
            <CardBody className="flex flex-wrap items-center gap-3">
              <Select
                value={settings.activeRole}
                onChange={(e) => {
                  setActiveRole(e.target.value as UserRole);
                  addToast({ title: "Role Switched", description: `Active demo role: ${e.target.value}`, variant: "info" });
                }}
                className="max-w-xs"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Role Permission Matrix (Simulation)" />
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                    <th className="px-3 py-2 font-semibold text-[#4B5563]">Module</th>
                    {ROLES.map((r) => (
                      <th key={r} className={`px-2.5 py-2 font-semibold ${settings.activeRole === r ? "text-[#2563EB] bg-[#EFF6FF]" : "text-[#4B5563]"}`}>
                        {r}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {PERMISSION_MATRIX.map((row) => (
                    <tr key={row.module}>
                      <td className="px-3 py-2 font-medium">{row.module}</td>
                      {ROLES.map((r) => (
                        <td key={r} className={`px-2.5 py-2 ${settings.activeRole === r ? "bg-[#EFF6FF]/50 font-medium" : "text-[#6B7280]"}`}>
                          {row.roles[r]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === "preferences" && (
        <Card>
          <CardHeader title="System & Notification Preferences" />
          <CardBody className="space-y-3 text-xs max-w-lg">
            <label className="flex items-center justify-between p-3 border border-[#E5E7EB] rounded cursor-pointer">
              <div>
                <div className="font-medium text-[#172B4D]">Operational Alert Notifications</div>
                <div className="text-[#6B7280]">Highlight delayed shipments &amp; expiring documents</div>
              </div>
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between p-3 border border-[#E5E7EB] rounded cursor-pointer">
              <div>
                <div className="font-medium text-[#172B4D]">Auto-Approve Low Value Expenses</div>
                <div className="text-[#6B7280]">Automatically approve toll &amp; fuel claims under ₹2,000</div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoApproveLowExpenses}
                onChange={(e) => updateSettings({ autoApproveLowExpenses: e.target.checked })}
              />
            </label>
          </CardBody>
        </Card>
      )}

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetDemoData}
        title="Reset Demo Dataset"
        description="This will clear all LocalStorage edits and restore the original 500 shipments, 100 customers, 50 vehicles, 60 drivers, and financial records."
        confirmLabel="Reset All Data"
      />
    </div>
  );
}
