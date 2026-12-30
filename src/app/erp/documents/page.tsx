"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select } from "@/components/ui/FormFields";
import { downloadDemoDocument, formatDate } from "@/lib/utils";
import type { DocumentCategory, DocumentRecord } from "@/types/erp";

const CATEGORIES: DocumentCategory[] = [
  "Vehicle Documents",
  "Driver Licences",
  "Shipment Documents",
  "Invoices",
  "Purchase Orders",
  "Insurance Documents",
  "Warehouse Documents",
];

export default function DocumentsPage() {
  const documents = useErpStore((s) => s.documents);
  const addDocument = useErpStore((s) => s.addDocument);
  const deleteDocument = useErpStore((s) => s.deleteDocument);
  const addToast = useErpStore((s) => s.addToast);

  const [catFilter, setCatFilter] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("Shipment Documents");
  const [entityId, setEntityId] = useState("SHP-2026-0500");
  const [entityName, setEntityName] = useState("Enterprise Consignment");
  const [expiryDate, setExpiryDate] = useState("2027-12-30");

  const filtered = useMemo(() => {
    return documents.filter((d) => (catFilter === "ALL" ? true : d.category === catFilter));
  }, [documents, catFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `DOC-${Date.now().toString().slice(-4)}`;
    addDocument({
      id,
      title,
      category,
      entityId,
      entityName,
      issueDate: "2026-12-30",
      expiryDate: expiryDate || null,
      status: "Valid",
      fileName: `${id}.txt`,
    });
    addToast({ title: "Document Registered", description: title, variant: "success" });
    setModalOpen(false);
    setTitle("");
  };

  const columns: ColumnDef<DocumentRecord, unknown>[] = [
    { accessorKey: "id", header: "Doc ID", cell: ({ row }) => <span className="font-mono text-xs">{row.original.id}</span> },
    { accessorKey: "title", header: "Document Title", cell: ({ row }) => <span className="text-xs font-medium">{row.original.title}</span> },
    { accessorKey: "category", header: "Category", cell: ({ row }) => <span className="text-xs text-[#4B5563]">{row.original.category}</span> },
    { accessorKey: "entityName", header: "Associated Entity", cell: ({ row }) => <span className="text-xs">{row.original.entityId} · {row.original.entityName}</span> },
    { accessorKey: "issueDate", header: "Issued", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.issueDate)}</span> },
    { accessorKey: "expiryDate", header: "Expiry", cell: ({ row }) => <span className="text-xs tabular-nums">{formatDate(row.original.expiryDate)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <Badge>{row.original.status}</Badge> },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              downloadDemoDocument(
                row.original.fileName.replace(".pdf", ".txt"),
                `LogiFlow ERP — SAMPLE DOCUMENT\nID: ${row.original.id}\nTitle: ${row.original.title}\nCategory: ${row.original.category}\nEntity: ${row.original.entityId} (${row.original.entityName})\nIssued: ${row.original.issueDate}\nExpiry: ${row.original.expiryDate ?? "N/A"}\nStatus: ${row.original.status}\n`
              )
            }
            className="p-1 text-[#4B5563] hover:text-[#2563EB] cursor-pointer"
            title="Download Sample File"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteDocument(row.original.id)}
            className="p-1 text-[#4B5563] hover:text-[#DC2626] cursor-pointer"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Document Management"
        description="Centralized compliance documents, driver licences, vehicle insurance, and consignment records."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Document Management" }]}
        actions={
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Register Document
          </Button>
        }
      />

      <DataTable
        data={filtered as unknown as Record<string, unknown>[]}
        columns={columns as ColumnDef<Record<string, unknown>, unknown>[]}
        searchPlaceholder="Search document title, entity, ID..."
        exportFilename="logiflow-documents"
        toolbarExtra={
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs">
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Document Record"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="doc-form">Save Document</Button>
          </>
        }
      >
        <form id="doc-form" onSubmit={handleCreate} className="space-y-3">
          <FieldWrapper label="Document Title" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Entity ID" required>
            <Input value={entityId} onChange={(e) => setEntityId(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Entity Name" required>
            <Input value={entityName} onChange={(e) => setEntityName(e.target.value)} required />
          </FieldWrapper>
          <FieldWrapper label="Expiry Date (Optional)">
            <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
