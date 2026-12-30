"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { generateSeedDataset, type SeedDataset } from "@/data/seed";
import type {
  AuditLog,
  Customer,
  DocumentRecord,
  Driver,
  Employee,
  ErpSettings,
  Expense,
  Invoice,
  InvoicePayment,
  LeaveRequest,
  LedgerEntry,
  Order,
  OrderStatus,
  Product,
  PurchaseOrder,
  PurchaseRequisition,
  RoutePlan,
  Shipment,
  ShipmentStatus,
  StockMovement,
  StockMovementType,
  Trip,
  TripStatus,
  UserRole,
  Vehicle,
  Vendor,
  Warehouse,
} from "@/types/erp";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "info" | "warning" | "danger";
}

interface ErpState extends SeedDataset {
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;

  // Shipments
  addShipment: (shipment: Shipment) => void;
  updateShipment: (id: string, patch: Partial<Shipment>) => void;
  updateShipmentStatus: (
    id: string,
    status: ShipmentStatus,
    location: string,
    note: string
  ) => void;
  deleteShipment: (id: string) => void;

  // Orders
  addOrder: (order: Order) => void;
  updateOrderStatus: (id: string, status: OrderStatus, linkedShipmentId?: string) => void;
  deleteOrder: (id: string) => void;

  // Fleet
  addVehicle: (vehicle: Vehicle) => void;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  addVehicleMaintenance: (
    vehicleId: string,
    record: { date: string; type: string; cost: number; notes: string }
  ) => void;
  addVehicleFuelLog: (
    vehicleId: string,
    log: { date: string; liters: number; cost: number; odometer: number }
  ) => void;

  // Drivers
  addDriver: (driver: Driver) => void;
  updateDriver: (id: string, patch: Partial<Driver>) => void;
  deleteDriver: (id: string) => void;

  // Trips
  addTrip: (trip: Trip) => void;
  updateTripStatus: (id: string, status: TripStatus) => void;
  updateTrip: (id: string, patch: Partial<Trip>) => void;

  // Warehouses
  addWarehouse: (wh: Warehouse) => void;
  updateWarehouse: (id: string, patch: Partial<Warehouse>) => void;
  addWarehouseActivity: (
    warehouseId: string,
    activity: Warehouse["activities"][number]
  ) => void;

  // Inventory
  addProduct: (product: Product) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  performStockOperation: (params: {
    productId: string;
    type: StockMovementType;
    quantity: number;
    reference: string;
    notes: string;
    targetWarehouseId?: string;
  }) => void;

  // Routes
  addRoute: (route: RoutePlan) => void;
  updateRoute: (id: string, patch: Partial<RoutePlan>) => void;
  deleteRoute: (id: string) => void;

  // Customers & Vendors
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  addVendor: (vendor: Vendor) => void;
  updateVendor: (id: string, patch: Partial<Vendor>) => void;
  deleteVendor: (id: string) => void;

  // Procurement
  addRequisition: (req: PurchaseRequisition) => void;
  updateRequisitionStatus: (
    id: string,
    status: PurchaseRequisition["status"]
  ) => void;
  addPurchaseOrder: (po: PurchaseOrder) => void;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrder["status"]) => void;

  // Invoicing & Expenses & Finance
  addInvoice: (invoice: Invoice) => void;
  updateInvoice: (id: string, patch: Partial<Invoice>) => void;
  recordInvoicePayment: (invoiceId: string, payment: InvoicePayment) => void;
  addExpense: (expense: Expense) => void;
  updateExpenseStatus: (id: string, status: Expense["status"]) => void;

  // HR
  addEmployee: (emp: Employee) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  updateLeaveStatus: (id: string, status: LeaveRequest["status"]) => void;
  addLeaveRequest: (req: LeaveRequest) => void;

  // Documents, Notifications, Settings
  addDocument: (doc: DocumentRecord) => void;
  deleteDocument: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<ErpSettings>) => void;
  setActiveRole: (role: UserRole) => void;
  setLanguage: (language: ErpSettings["language"]) => void;
  setTheme: (theme: ErpSettings["theme"]) => void;

  // Reset
  resetDemoData: () => void;
}

const initialSeed = generateSeedDataset();

function makeAudit(
  state: ErpState,
  action: string,
  module: string,
  entityId: string,
  details: string
): AuditLog {
  return {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString().slice(0, 19),
    user: state.settings.activeUserName,
    role: state.settings.activeRole,
    action,
    module,
    entityId,
    details,
  };
}

const LEGACY_KEYS = ["spanyx-erp-store-v1", "logiflow-erp-store-v2"];

const safeStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Clear legacy keys if quota exceeded and retry once
      for (const oldKey of LEGACY_KEYS) {
        try {
          window.localStorage.removeItem(oldKey);
        } catch {
          // ignore
        }
      }
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Gracefully skip persistence if browser quota is full
      }
    }
  },
  removeItem: (name: string): void => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

export const useErpStore = create<ErpState>()(
  persist(
    (set, get) => ({
      ...initialSeed,
      toasts: [],

      addToast: (toast) => {
        const id = `TST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
        if (typeof window !== "undefined") {
          setTimeout(() => {
            get().dismissToast(id);
          }, 3800);
        }
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      // Shipments
      addShipment: (shipment) =>
        set((s) => ({
          shipments: [shipment, ...s.shipments],
          customers: s.customers.map((c) =>
            c.id === shipment.customerId
              ? { ...c, totalRevenue: c.totalRevenue + shipment.totalAmount }
              : c
          ),
          auditLogs: [
            makeAudit(
              s,
              "Created Shipment",
              "Shipments",
              shipment.id,
              `${shipment.origin} → ${shipment.destination} for ${shipment.customerName}`
            ),
            ...s.auditLogs,
          ],
        })),

      updateShipment: (id, patch) =>
        set((s) => ({
          shipments: s.shipments.map((sh) =>
            sh.id === id ? { ...sh, ...patch } : sh
          ),
          auditLogs: [
            makeAudit(s, "Updated Shipment", "Shipments", id, "Modified shipment details."),
            ...s.auditLogs,
          ],
        })),

      updateShipmentStatus: (id, status, location, note) =>
        set((s) => ({
          shipments: s.shipments.map((sh) => {
            if (sh.id !== id) return sh;
            const event = {
              id: `SHIST-${Date.now()}`,
              timestamp: new Date().toISOString().slice(0, 19),
              status,
              location: location || sh.origin,
              note: note || `Status updated to ${status}`,
              updatedBy: s.settings.activeUserName,
            };
            return {
              ...sh,
              status,
              actualDelivery:
                status === "Delivered"
                  ? new Date().toISOString().slice(0, 10)
                  : sh.actualDelivery,
              history: [...sh.history, event],
            };
          }),
          auditLogs: [
            makeAudit(
              s,
              "Status Updated",
              "Shipments",
              id,
              `Changed status to ${status}`
            ),
            ...s.auditLogs,
          ],
        })),

      deleteShipment: (id) =>
        set((s) => ({
          shipments: s.shipments.filter((sh) => sh.id !== id),
          auditLogs: [
            makeAudit(s, "Deleted Shipment", "Shipments", id, "Removed shipment record."),
            ...s.auditLogs,
          ],
        })),

      // Orders
      addOrder: (order) =>
        set((s) => ({
          orders: [order, ...s.orders],
          auditLogs: [
            makeAudit(s, "Created Order", "Orders", order.id, `${order.orderType} for ${order.partyName}`),
            ...s.auditLogs,
          ],
        })),

      updateOrderStatus: (id, status, linkedShipmentId) =>
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status,
                  linkedShipmentId: linkedShipmentId ?? o.linkedShipmentId,
                }
              : o
          ),
          auditLogs: [
            makeAudit(s, "Order Status Updated", "Orders", id, `Status set to ${status}`),
            ...s.auditLogs,
          ],
        })),

      deleteOrder: (id) =>
        set((s) => ({
          orders: s.orders.filter((o) => o.id !== id),
        })),

      // Fleet
      addVehicle: (vehicle) =>
        set((s) => ({
          vehicles: [vehicle, ...s.vehicles],
          auditLogs: [
            makeAudit(s, "Added Vehicle", "Fleet", vehicle.id, vehicle.registrationNumber),
            ...s.auditLogs,
          ],
        })),

      updateVehicle: (id, patch) =>
        set((s) => ({
          vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
        })),

      deleteVehicle: (id) =>
        set((s) => ({
          vehicles: s.vehicles.filter((v) => v.id !== id),
        })),

      addVehicleMaintenance: (vehicleId, record) =>
        set((s) => ({
          vehicles: s.vehicles.map((v) =>
            v.id === vehicleId
              ? {
                  ...v,
                  lastServiceDate: record.date,
                  maintenanceHistory: [
                    { id: `MNT-${Date.now()}`, ...record },
                    ...v.maintenanceHistory,
                  ],
                }
              : v
          ),
        })),

      addVehicleFuelLog: (vehicleId, log) =>
        set((s) => ({
          vehicles: s.vehicles.map((v) =>
            v.id === vehicleId
              ? {
                  ...v,
                  mileageKm: Math.max(v.mileageKm, log.odometer),
                  fuelLogs: [{ id: `FUL-${Date.now()}`, ...log }, ...v.fuelLogs],
                }
              : v
          ),
        })),

      // Drivers
      addDriver: (driver) =>
        set((s) => ({
          drivers: [driver, ...s.drivers],
          auditLogs: [
            makeAudit(s, "Added Driver", "Drivers", driver.id, driver.fullName),
            ...s.auditLogs,
          ],
        })),

      updateDriver: (id, patch) =>
        set((s) => ({
          drivers: s.drivers.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        })),

      deleteDriver: (id) =>
        set((s) => ({
          drivers: s.drivers.filter((d) => d.id !== id),
        })),

      // Trips
      addTrip: (trip) =>
        set((s) => ({
          trips: [trip, ...s.trips],
          auditLogs: [
            makeAudit(s, "Created Trip", "Transport", trip.id, `${trip.origin} → ${trip.destination}`),
            ...s.auditLogs,
          ],
        })),

      updateTripStatus: (id, status) =>
        set((s) => ({
          trips: s.trips.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  actualArrival:
                    status === "Completed"
                      ? new Date().toISOString().slice(0, 10)
                      : t.actualArrival,
                }
              : t
          ),
        })),

      updateTrip: (id, patch) =>
        set((s) => ({
          trips: s.trips.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        })),

      // Warehouses
      addWarehouse: (wh) =>
        set((s) => ({
          warehouses: [wh, ...s.warehouses],
        })),

      updateWarehouse: (id, patch) =>
        set((s) => ({
          warehouses: s.warehouses.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        })),

      addWarehouseActivity: (warehouseId, activity) =>
        set((s) => ({
          warehouses: s.warehouses.map((w) =>
            w.id === warehouseId
              ? { ...w, activities: [activity, ...w.activities] }
              : w
          ),
        })),

      // Inventory
      addProduct: (product) =>
        set((s) => ({
          products: [product, ...s.products],
        })),

      updateProduct: (id, patch) =>
        set((s) => ({
          products: s.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),

      performStockOperation: ({
        productId,
        type,
        quantity,
        reference,
        notes,
        targetWarehouseId,
      }) =>
        set((s) => {
          const prod = s.products.find((p) => p.id === productId);
          if (!prod) return s;

          let nextQty = prod.availableQty;
          if (type === "Stock In") nextQty += quantity;
          else if (type === "Stock Out") nextQty = Math.max(0, prod.availableQty - quantity);
          else if (type === "Adjustment") nextQty = Math.max(0, quantity);
          else if (type === "Transfer") nextQty = Math.max(0, prod.availableQty - quantity);

          const movement: StockMovement = {
            id: `MOV-${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            warehouseId: targetWarehouseId ?? prod.warehouseId,
            warehouseName:
              s.warehouses.find((w) => w.id === (targetWarehouseId ?? prod.warehouseId))
                ?.name ?? prod.warehouseName,
            type,
            quantity,
            reference,
            notes,
            performedBy: s.settings.activeUserName,
          };

          return {
            products: s.products.map((p) =>
              p.id === productId
                ? {
                    ...p,
                    availableQty: nextQty,
                    lastUpdated: new Date().toISOString().slice(0, 10),
                  }
                : p
            ),
            stockMovements: [movement, ...s.stockMovements],
            auditLogs: [
              makeAudit(
                s,
                type,
                "Inventory",
                prod.sku,
                `${type} of ${quantity} ${prod.unit} (New balance: ${nextQty})`
              ),
              ...s.auditLogs,
            ],
          };
        }),

      // Routes
      addRoute: (route) =>
        set((s) => ({
          routes: [route, ...s.routes],
        })),

      updateRoute: (id, patch) =>
        set((s) => ({
          routes: s.routes.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),

      deleteRoute: (id) =>
        set((s) => ({
          routes: s.routes.filter((r) => r.id !== id),
        })),

      // Customers & Vendors
      addCustomer: (customer) =>
        set((s) => ({
          customers: [customer, ...s.customers],
          auditLogs: [
            makeAudit(s, "Added Customer", "Customers", customer.id, customer.name),
            ...s.auditLogs,
          ],
        })),

      updateCustomer: (id, patch) =>
        set((s) => ({
          customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      deleteCustomer: (id) =>
        set((s) => ({
          customers: s.customers.filter((c) => c.id !== id),
        })),

      addVendor: (vendor) =>
        set((s) => ({
          vendors: [vendor, ...s.vendors],
        })),

      updateVendor: (id, patch) =>
        set((s) => ({
          vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...patch } : v)),
        })),

      deleteVendor: (id) =>
        set((s) => ({
          vendors: s.vendors.filter((v) => v.id !== id),
        })),

      // Procurement
      addRequisition: (req) =>
        set((s) => ({
          requisitions: [req, ...s.requisitions],
        })),

      updateRequisitionStatus: (id, status) =>
        set((s) => ({
          requisitions: s.requisitions.map((r) =>
            r.id === id ? { ...r, status } : r
          ),
        })),

      addPurchaseOrder: (po) =>
        set((s) => ({
          purchaseOrders: [po, ...s.purchaseOrders],
          auditLogs: [
            makeAudit(s, "Created PO", "Procurement", po.id, `Vendor: ${po.vendorName}`),
            ...s.auditLogs,
          ],
        })),

      updatePurchaseOrderStatus: (id, status) =>
        set((s) => ({
          purchaseOrders: s.purchaseOrders.map((po) =>
            po.id === id ? { ...po, status } : po
          ),
        })),

      // Invoicing & Expenses & Finance
      addInvoice: (invoice) =>
        set((s) => {
          const vNo = `JV-${invoice.id}`;
          const newEntries: LedgerEntry[] =
            invoice.status !== "Draft"
              ? [
                  {
                    id: `LED-${Date.now()}-1`,
                    date: invoice.issueDate,
                    voucherNo: vNo,
                    accountName: "Accounts Receivable",
                    accountType: "Asset",
                    description: `Invoice ${invoice.id} — ${invoice.customerName}`,
                    debit: invoice.totalAmount,
                    credit: 0,
                    reference: invoice.id,
                  },
                  {
                    id: `LED-${Date.now()}-2`,
                    date: invoice.issueDate,
                    voucherNo: vNo,
                    accountName: "Freight & Logistics Revenue",
                    accountType: "Revenue",
                    description: `Service Revenue — ${invoice.id}`,
                    debit: 0,
                    credit: invoice.subtotal,
                    reference: invoice.id,
                  },
                  {
                    id: `LED-${Date.now()}-3`,
                    date: invoice.issueDate,
                    voucherNo: vNo,
                    accountName: "Output GST Payable (18%)",
                    accountType: "Liability",
                    description: `CGST + SGST on ${invoice.id}`,
                    debit: 0,
                    credit: invoice.cgst + invoice.sgst,
                    reference: invoice.id,
                  },
                ]
              : [];

          return {
            invoices: [invoice, ...s.invoices],
            customers: s.customers.map((c) =>
              c.id === invoice.customerId && invoice.status !== "Draft"
                ? {
                    ...c,
                    outstandingBalance:
                      c.outstandingBalance + (invoice.totalAmount - invoice.paidAmount),
                  }
                : c
            ),
            ledgerEntries: [...newEntries, ...s.ledgerEntries],
            auditLogs: [
              makeAudit(
                s,
                "Created Invoice",
                "Invoicing",
                invoice.id,
                `Total ₹${invoice.totalAmount} for ${invoice.customerName}`
              ),
              ...s.auditLogs,
            ],
          };
        }),

      updateInvoice: (id, patch) =>
        set((s) => ({
          invoices: s.invoices.map((inv) =>
            inv.id === id ? { ...inv, ...patch } : inv
          ),
        })),

      recordInvoicePayment: (invoiceId, payment) =>
        set((s) => {
          const target = s.invoices.find((i) => i.id === invoiceId);
          if (!target) return s;
          const nextPaid = Math.min(target.totalAmount, target.paidAmount + payment.amount);
          const nextStatus: Invoice["status"] =
            nextPaid >= target.totalAmount
              ? "Paid"
              : nextPaid > 0
                ? "Partially Paid"
                : target.status;

          const vNo = `RCPT-${Date.now().toString().slice(-5)}`;
          const newLedger: LedgerEntry[] = [
            {
              id: `LED-P-${Date.now()}-1`,
              date: payment.date,
              voucherNo: vNo,
              accountName: "HDFC Corporate Bank A/c",
              accountType: "Asset",
              description: `Payment received for ${invoiceId} (${payment.mode})`,
              debit: payment.amount,
              credit: 0,
              reference: invoiceId,
            },
            {
              id: `LED-P-${Date.now()}-2`,
              date: payment.date,
              voucherNo: vNo,
              accountName: "Accounts Receivable",
              accountType: "Asset",
              description: `Settlement against ${invoiceId}`,
              debit: 0,
              credit: payment.amount,
              reference: invoiceId,
            },
          ];

          return {
            invoices: s.invoices.map((inv) =>
              inv.id === invoiceId
                ? {
                    ...inv,
                    paidAmount: nextPaid,
                    status: nextStatus,
                    payments: [...inv.payments, payment],
                  }
                : inv
            ),
            customers: s.customers.map((c) =>
              c.id === target.customerId
                ? {
                    ...c,
                    outstandingBalance: Math.max(0, c.outstandingBalance - payment.amount),
                  }
                : c
            ),
            ledgerEntries: [...newLedger, ...s.ledgerEntries],
            auditLogs: [
              makeAudit(
                s,
                "Recorded Payment",
                "Invoicing",
                invoiceId,
                `Received ₹${payment.amount} via ${payment.mode}`
              ),
              ...s.auditLogs,
            ],
          };
        }),

      addExpense: (expense) =>
        set((s) => ({
          expenses: [expense, ...s.expenses],
          auditLogs: [
            makeAudit(
              s,
              "Submitted Expense",
              "Expenses",
              expense.id,
              `${expense.category} — ₹${expense.amount}`
            ),
            ...s.auditLogs,
          ],
        })),

      updateExpenseStatus: (id, status) =>
        set((s) => {
          const exp = s.expenses.find((e) => e.id === id);
          if (!exp) return s;
          const vNo = `JV-EXP-${id}`;
          const newLedger: LedgerEntry[] =
            status === "Approved" && exp.status !== "Approved"
              ? [
                  {
                    id: `LED-E-${Date.now()}-1`,
                    date: exp.date,
                    voucherNo: vNo,
                    accountName: `${exp.category} Expense`,
                    accountType: "Expense",
                    description: exp.description,
                    debit: exp.amount,
                    credit: 0,
                    reference: exp.id,
                  },
                  {
                    id: `LED-E-${Date.now()}-2`,
                    date: exp.date,
                    voucherNo: vNo,
                    accountName: "HDFC Corporate Bank A/c",
                    accountType: "Asset",
                    description: `Paid to ${exp.vendorName}`,
                    debit: 0,
                    credit: exp.amount,
                    reference: exp.id,
                  },
                ]
              : [];
          return {
            expenses: s.expenses.map((e) => (e.id === id ? { ...e, status } : e)),
            ledgerEntries: [...newLedger, ...s.ledgerEntries],
          };
        }),

      // HR
      addEmployee: (emp) =>
        set((s) => ({
          employees: [emp, ...s.employees],
        })),

      updateEmployee: (id, patch) =>
        set((s) => ({
          employees: s.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),

      updateLeaveStatus: (id, status) =>
        set((s) => ({
          leaveRequests: s.leaveRequests.map((l) =>
            l.id === id ? { ...l, status } : l
          ),
        })),

      addLeaveRequest: (req) =>
        set((s) => ({
          leaveRequests: [req, ...s.leaveRequests],
        })),

      // Documents & Notifications & Settings
      addDocument: (doc) =>
        set((s) => ({
          documents: [doc, ...s.documents],
        })),

      deleteDocument: (id) =>
        set((s) => ({
          documents: s.documents.filter((d) => d.id !== id),
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        })),

      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      updateSettings: (patch) =>
        set((s) => ({
          settings: { ...s.settings, ...patch },
          auditLogs: [
            makeAudit(s, "Updated Settings", "Settings", "SYS-CONFIG", "Updated system preferences."),
            ...s.auditLogs,
          ],
        })),

      setActiveRole: (role) =>
        set((s) => ({
          settings: { ...s.settings, activeRole: role },
        })),

      setLanguage: (language) =>
        set((s) => ({
          settings: { ...s.settings, language },
        })),

      setTheme: (theme) =>
        set((s) => ({
          settings: { ...s.settings, theme },
        })),

      resetDemoData: () => {
        const fresh = generateSeedDataset();
        set({
          ...fresh,
          toasts: [
            {
              id: `TST-${Date.now()}`,
              title: "Demo Dataset Reset",
              description: "All 500 shipments and interconnected ERP records restored.",
              variant: "info",
            },
          ],
        });
      },
    }),
    {
      name: "logiflow-erp-store-v3",
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => {
        // Exclude ephemeral toasts from LocalStorage
        const { toasts: _toasts, ...rest } = state;
        void _toasts;
        return rest;
      },
    }
  )
);
