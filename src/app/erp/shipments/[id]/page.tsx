"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { FieldWrapper, Input, Select, Textarea } from "@/components/ui/FormFields";
import { downloadDemoDocument, formatDate, formatDateTime, formatINR, triggerPrint } from "@/lib/utils";
import type { ShipmentStatus } from "@/types/erp";

const LIFECYCLE_STATUSES: ShipmentStatus[] = [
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

export default function ShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const shipments = useErpStore((s) => s.shipments);
  const updateShipmentStatus = useErpStore((s) => s.updateShipmentStatus);
  const addToast = useErpStore((s) => s.addToast);

  const shipment = shipments.find((s) => s.id === id);

  const [activeTab, setActiveTab] = useState("overview");
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState<ShipmentStatus>("In Transit");
  const [statusLocation, setStatusLocation] = useState("");
  const [statusNote, setStatusNote] = useState("");

  if (!shipment) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Shipment Not Found"
          breadcrumbs={[
            { label: "LogiFlow ERP", href: "/erp" },
            { label: "Shipments", href: "/erp/shipments" },
            { label: id },
          ]}
        />
        <Card>
          <CardBody className="py-10 text-center text-xs text-[#6B7280]">
            Shipment <span className="font-mono font-medium">{id}</span> was not found.{" "}
            <Link href="/erp/shipments" className="text-[#2563EB] hover:underline">
              Return to Shipments
            </Link>
          </CardBody>
        </Card>
      </div>
    );
  }

  const handleOpenStatusModal = () => {
    setNextStatus(shipment.status);
    setStatusLocation(shipment.origin);
    setStatusNote("");
    setStatusModalOpen(true);
  };

  const handleStatusSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateShipmentStatus(shipment.id, nextStatus, statusLocation, statusNote);
    addToast({
      title: "Shipment Status Updated",
      description: `${shipment.id} moved to ${nextStatus}.`,
      variant: "success",
    });
    setStatusModalOpen(false);
  };

  const handleConfirmDelivery = () => {
    updateShipmentStatus(
      shipment.id,
      "Delivered",
      shipment.destination,
      "Delivery confirmed with electronic Proof of Delivery (POD)."
    );
    addToast({
      title: "Delivery Confirmed",
      description: `${shipment.id} marked as Delivered.`,
      variant: "success",
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Shipment ${shipment.id}`}
        description={`${shipment.customerName} · ${shipment.origin} → ${shipment.destination}`}
        breadcrumbs={[
          { label: "LogiFlow ERP", href: "/erp" },
          { label: "Shipments", href: "/erp/shipments" },
          { label: shipment.id },
        ]}
        actions={
          <>
            <Button variant="secondary" onClick={triggerPrint}>
              Print Summary
            </Button>
            {shipment.status !== "Delivered" && shipment.status !== "Cancelled" && (
              <Button variant="secondary" onClick={handleConfirmDelivery}>
                Confirm Delivery
              </Button>
            )}
            <Button variant="primary" onClick={handleOpenStatusModal}>
              Update Status
            </Button>
          </>
        }
      />

      {/* Key Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 min-w-0 overflow-hidden">
          <div className="text-[11px] uppercase tracking-wider text-[#6B7280] truncate">Status</div>
          <div className="mt-1">
            <Badge>{shipment.status}</Badge>
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 min-w-0 overflow-hidden">
          <div className="text-[11px] uppercase tracking-wider text-[#6B7280] truncate">Payment</div>
          <div className="mt-1">
            <Badge>{shipment.paymentStatus}</Badge>
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 min-w-0 overflow-hidden">
          <div className="text-[11px] uppercase tracking-wider text-[#6B7280] truncate">Total Amount</div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[#172B4D] truncate">
            {formatINR(shipment.totalAmount)}
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 min-w-0 overflow-hidden">
          <div className="text-[11px] uppercase tracking-wider text-[#6B7280] truncate">Expected Delivery</div>
          <div className="mt-1 text-sm font-medium tabular-nums text-[#172B4D] truncate">
            {formatDate(shipment.expectedDelivery)}
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-3 min-w-0 overflow-hidden">
          <div className="text-[11px] uppercase tracking-wider text-[#6B7280] truncate">Assigned Vehicle</div>
          <div className="mt-1 text-sm font-mono text-[#172B4D] truncate">
            {shipment.vehicleReg}
          </div>
        </div>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "tracking", label: "Tracking", count: shipment.history.length },
          { id: "documents", label: "Documents", count: shipment.documents.length },
          { id: "charges", label: "Charges" },
          { id: "history", label: "Activity History", count: shipment.history.length },
        ]}
      />

      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader title="Consignment & Route Details" />
            <CardBody className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Customer</span>
                <span className="font-medium text-[#172B4D]">{shipment.customerName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Booking Date</span>
                <span className="tabular-nums">{formatDate(shipment.bookingDate)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Pickup Address</span>
                <span className="text-right max-w-xs">{shipment.pickupAddress}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Delivery Address</span>
                <span className="text-right max-w-xs">{shipment.deliveryAddress}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Type / Mode</span>
                <span>{shipment.shipmentType} · {shipment.transportMode}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#6B7280]">Expected Pickup</span>
                <span className="tabular-nums">{formatDate(shipment.expectedPickup)}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Cargo & Fleet Assignment" />
            <CardBody className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Cargo Description</span>
                <span className="font-medium text-[#172B4D]">{shipment.cargoDescription}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Weight / Volume</span>
                <span className="tabular-nums">{shipment.weightKg.toLocaleString("en-IN")} kg · {shipment.volumeCbm} CBM</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Packages</span>
                <span className="tabular-nums">{shipment.packages}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Vehicle Registration</span>
                <span className="font-mono">{shipment.vehicleReg}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#E5E7EB]">
                <span className="text-[#6B7280]">Assigned Driver</span>
                <span>{shipment.driverName}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#6B7280]">Actual Delivery</span>
                <span className="tabular-nums">{formatDate(shipment.actualDelivery)}</span>
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {activeTab === "tracking" && (
        <Card>
          <CardHeader
            title="Consignment Tracking Timeline"
            subtitle="Demonstration tracking milestones — not live GPS telemetry"
          />
          <CardBody>
            <div className="space-y-4">
              {[...shipment.history].reverse().map((ev, idx) => (
                <div key={ev.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className={`h-2.5 w-2.5 rounded-full mt-1 ${
                        idx === 0 ? "bg-[#2563EB]" : "bg-[#9CA3AF]"
                      }`}
                    />
                    {idx < shipment.history.length - 1 && (
                      <span className="w-px flex-1 bg-[#E5E7EB] my-1" />
                    )}
                  </div>
                  <div className="pb-3">
                    <div className="flex items-center gap-2">
                      <Badge>{ev.status}</Badge>
                      <span className="text-xs font-medium text-[#172B4D]">{ev.location}</span>
                      <span className="text-[11px] text-[#6B7280] tabular-nums">
                        {formatDateTime(ev.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B5563] mt-1">{ev.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === "documents" && (
        <Card>
          <CardHeader title="Shipment Documents" subtitle="Browser-generated demonstration consignment records" />
          <CardBody className="p-0">
            <div className="divide-y divide-[#E5E7EB]">
              {shipment.documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div>
                    <div className="font-medium text-[#172B4D]">{doc.name}</div>
                    <div className="text-[#6B7280]">{doc.type} · Issued {formatDate(doc.date)}</div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      downloadDemoDocument(
                        `${shipment.id}-${doc.id}.txt`,
                        `LogiFlow ERP — DEMO DOCUMENT\nDocument: ${doc.name}\nType: ${doc.type}\nShipment: ${shipment.id}\nCustomer: ${shipment.customerName}\nCorridor: ${shipment.origin} -> ${shipment.destination}\nVehicle: ${shipment.vehicleReg}\n`
                      )
                    }
                  >
                    Download
                  </Button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === "charges" && (
        <Card>
          <CardHeader title="Freight & Tax Breakdown" />
          <CardBody className="max-w-lg space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Base Freight Charges</span>
              <span className="tabular-nums font-medium">{formatINR(shipment.freightCharges)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Additional / Handling Charges</span>
              <span className="tabular-nums font-medium">{formatINR(shipment.additionalCharges)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">Transit Insurance</span>
              <span className="tabular-nums font-medium">{formatINR(shipment.insurance)}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#E5E7EB]">
              <span className="text-[#6B7280]">GST (18%)</span>
              <span className="tabular-nums font-medium">{formatINR(shipment.tax)}</span>
            </div>
            <div className="flex justify-between py-2 bg-[#F7F8FA] px-3 rounded border border-[#E5E7EB] text-sm font-semibold">
              <span>Total Consignment Value</span>
              <span className="tabular-nums">{formatINR(shipment.totalAmount)}</span>
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === "history" && (
        <Card>
          <CardHeader title="Activity History" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Timestamp</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Status</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Location</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Updated By</th>
                  <th className="px-4 py-2 text-[11px] font-semibold uppercase text-[#4B5563]">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {[...shipment.history].reverse().map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-2 tabular-nums text-[#6B7280]">{formatDateTime(ev.timestamp)}</td>
                    <td className="px-4 py-2"><Badge>{ev.status}</Badge></td>
                    <td className="px-4 py-2">{ev.location}</td>
                    <td className="px-4 py-2">{ev.updatedBy}</td>
                    <td className="px-4 py-2 text-[#4B5563]">{ev.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title={`Update Status — ${shipment.id}`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setStatusModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="status-update-form">Save Status</Button>
          </>
        }
      >
        <form id="status-update-form" onSubmit={handleStatusSave} className="space-y-3">
          <FieldWrapper label="New Status" required>
            <Select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as ShipmentStatus)}
            >
              {LIFECYCLE_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </Select>
          </FieldWrapper>
          <FieldWrapper label="Current Location / Hub" required>
            <Input
              value={statusLocation}
              onChange={(e) => setStatusLocation(e.target.value)}
              required
            />
          </FieldWrapper>
          <FieldWrapper label="Activity Note">
            <Textarea
              rows={3}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional checkpoint or POD notes..."
            />
          </FieldWrapper>
        </form>
      </Modal>
    </div>
  );
}
