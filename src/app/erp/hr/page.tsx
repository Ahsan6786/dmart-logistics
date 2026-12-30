"use client";

import React, { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { formatDate, formatINR } from "@/lib/utils";
import type { Employee, LeaveRequest } from "@/types/erp";

export default function HumanResourcesPage() {
  const employees = useErpStore((s) => s.employees);
  const leaveRequests = useErpStore((s) => s.leaveRequests);
  const addEmployee = useErpStore((s) => s.addEmployee);
  const updateLeaveStatus = useErpStore((s) => s.updateLeaveStatus);
  const addToast = useErpStore((s) => s.addToast);

  const [tab, setTab] = useState("directory");
  const [modalOpen, setModalOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState<Employee["department"]>("Operations");
  const [designation, setDesignation] = useState("Operations Executive");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+91 98");
  const [salary, setSalary] = useState("48000");

  const stats = useMemo(() => {
    const monthlyPayroll = employees
      .filter((e) => e.status === "Active")
      .reduce((s, e) => s + e.salary, 0);
    const present = employees.filter((e) => e.attendanceStatus === "Present").length;
    const pendingLeaves = leaveRequests.filter((l) => l.status === "Pending").length;
    return { count: employees.length, present, monthlyPayroll, pendingLeaves };
  }, [employees, leaveRequests]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `EMP-${String(employees.length + 1).padStart(3, "0")}`;
    addEmployee({
      id,
      fullName,
      department,
      designation,
      email: email || `${id.toLowerCase()}@logiflow.io`,
      phone,
      joiningDate: "2026-12-30",
      salary: Number(salary) || 40000,
      attendanceStatus: "Present",
      leaveBalance: 12,
      status: "Active",
    });
    addToast({ title: "Employee Added", description: `${fullName} (${id})`, variant: "success" });
    setModalOpen(false);
    setFullName("");
  };

  const empCols: ColumnDef<Employee, unknown>[] = [
    { accessorKey: "id", header: "Emp ID", cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span> },
    { accessorKey: "fullName", header: "Name", cell: ({ row }) => <span className="text-xs font-semibold">{row.original.fullName}</span> },
    { accessorKey: "department", header: "Department", cell: ({ row }) => <span className="text-xs">{row.original.department}</span> },
    { accessorKey: "designation", header: "Designation", cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.designation}</span> },
    { accessorKey: "joiningDate", header: "Joined", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.joiningDate)}</span> },
    { accessorKey: "salary", header: "Monthly CTC", cell: ({ row }) => <span className="text-xs font-medium tabular-nums">{formatINR(row.original.salary)}</span> },
    { accessorKey: "attendanceStatus", header: "Today", cell: ({ row }) => <Badge>{row.original.attendanceStatus}</Badge> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
  ];

  const leaveCols: ColumnDef<LeaveRequest, unknown>[] = [
    { accessorKey: "id", header: "Req ID", cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span> },
    { accessorKey: "employeeName", header: "Employee", cell: ({ row }) => <span className="text-xs font-semibold">{row.original.employeeName}</span> },
    { accessorKey: "department", header: "Dept", cell: ({ row }) => <span className="text-xs">{row.original.department}</span> },
    { accessorKey: "leaveType", header: "Type", cell: ({ row }) => <span className="text-xs">{row.original.leaveType}</span> },
    { accessorKey: "days", header: "Days", cell: ({ row }) => <span className="text-xs tabular-nums">{row.original.days}d ({formatDate(row.original.fromDate)})</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "action",
      header: "Action",
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === "Pending" ? (
          <div className="flex gap-1">
            <Button variant="secondary" size="sm" onClick={() => updateLeaveStatus(row.original.id, "Approved")}>Approve</Button>
            <Button variant="ghost" size="sm" onClick={() => updateLeaveStatus(row.original.id, "Rejected")}>Reject</Button>
          </div>
        ) : (
          <span className="text-xs text-[#6B7280]">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Human Resources"
        description="Employee directory, attendance tracking, leave approvals, and monthly payroll overview."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Human Resources" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add Employee
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Total Employees" value={stats.count} />
        <KpiCard label="Present Today" value={stats.present} tone="success" />
        <KpiCard label="Monthly Payroll" value={formatINR(stats.monthlyPayroll)} tone="info" />
        <KpiCard label="Pending Leaves" value={stats.pendingLeaves} tone="warning" />
      </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: "directory", label: "Employee Directory & Payroll", count: employees.length },
          { id: "leaves", label: "Leave Management", count: leaveRequests.length },
        ]}
      />

      {tab === "directory" ? (
        <DataTable
          data={employees as unknown as Record<string, unknown>[]}
          columns={empCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search employee name, ID, department..."
          exportFilename="logiflow-employees"
        />
      ) : (
        <DataTable
          data={leaveRequests as unknown as Record<string, unknown>[]}
          columns={leaveCols as ColumnDef<Record<string, unknown>, unknown>[]}
          searchPlaceholder="Search leave requests..."
          exportFilename="logiflow-leaves"
        />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Employee"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="emp-form">Save Employee</Button>
          </>
        }
      >
        <form id="emp-form" onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Full Name" required>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Department" required>
            <Select value={department} onChange={(e) => setDepartment(e.target.value as Employee["department"])}>
              <option value="Operations">Operations</option>
              <option value="Fleet">Fleet</option>
              <option value="Warehouse">Warehouse</option>
              <option value="Finance">Finance</option>
              <option value="HR">HR</option>
              <option value="Customer Service">Customer Service</option>
              <option value="Procurement">Procurement</option>
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Designation" required>
            <Input value={designation} onChange={(e) => setDesignation(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Monthly Salary (INR)" required>
            <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Phone" required>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
