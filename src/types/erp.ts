export type ShipmentStatus =
  | "Booked"
  | "Confirmed"
  | "Picked Up"
  | "In Transit"
  | "At Warehouse"
  | "Out for Delivery"
  | "Delivered"
  | "Delayed"
  | "Cancelled";

export type ShipmentType =
  | "FTL"
  | "LTL"
  | "Express"
  | "Cold Chain"
  | "Container"
  | "Air Freight";

export type TransportMode = "Road" | "Rail" | "Air" | "Multimodal";

export type PaymentStatus = "Unpaid" | "Partially Paid" | "Paid";

export interface ShipmentHistoryEvent {
  id: string;
  timestamp: string;
  status: ShipmentStatus;
  location: string;
  note: string;
  updatedBy: string;
}

export interface ShipmentDocumentRef {
  id: string;
  name: string;
  type: string;
  date: string;
}

export interface Shipment {
  id: string;
  customerId: string;
  customerName: string;
  bookingDate: string;
  origin: string;
  destination: string;
  pickupAddress: string;
  deliveryAddress: string;
  shipmentType: ShipmentType;
  cargoDescription: string;
  weightKg: number;
  volumeCbm: number;
  packages: number;
  transportMode: TransportMode;
  vehicleId: string;
  vehicleReg: string;
  driverId: string;
  driverName: string;
  expectedPickup: string;
  expectedDelivery: string;
  actualDelivery: string | null;
  freightCharges: number;
  additionalCharges: number;
  insurance: number;
  tax: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  status: ShipmentStatus;
  documents: ShipmentDocumentRef[];
  history: ShipmentHistoryEvent[];
}

export type OrderType =
  | "Sales Order"
  | "Transport Order"
  | "Delivery Order"
  | "Purchase Order";

export type OrderStatus =
  | "Draft"
  | "Submitted"
  | "Approved"
  | "Shipment Created"
  | "Completed"
  | "Cancelled";

export interface Order {
  id: string;
  orderType: OrderType;
  customerId: string;
  partyName: string;
  orderDate: string;
  expectedDate: string;
  origin: string;
  destination: string;
  itemsCount: number;
  totalAmount: number;
  status: OrderStatus;
  linkedShipmentId: string | null;
  notes: string;
}

export type VehicleCategory =
  | "Heavy Trucks"
  | "Light Commercial Vehicles"
  | "Trailers"
  | "Refrigerated Vehicles"
  | "Container Trucks"
  | "Delivery Vans";

export type VehicleStatus =
  | "Available"
  | "Assigned"
  | "In Transit"
  | "Maintenance"
  | "Inactive";

export interface MaintenanceRecord {
  id: string;
  date: string;
  type: string;
  cost: number;
  notes: string;
}

export interface FuelLog {
  id: string;
  date: string;
  liters: number;
  cost: number;
  odometer: number;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  category: VehicleCategory;
  manufacturer: string;
  model: string;
  year: number;
  capacityTons: number;
  fuelType: "Diesel" | "CNG" | "Electric";
  mileageKm: number;
  assignedDriverId: string | null;
  assignedDriverName: string | null;
  insuranceExpiry: string;
  fitnessExpiry: string;
  pollutionExpiry: string;
  lastServiceDate: string;
  nextServiceDate: string;
  status: VehicleStatus;
  maintenanceHistory: MaintenanceRecord[];
  fuelLogs: FuelLog[];
}

export type DriverEmploymentStatus =
  | "Active"
  | "On Trip"
  | "On Leave"
  | "Inactive";

export interface Driver {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  address: string;
  licenceNumber: string;
  licenceExpiry: string;
  assignedVehicleId: string | null;
  assignedVehicleReg: string | null;
  employmentStatus: DriverEmploymentStatus;
  joiningDate: string;
  emergencyContact: string;
  salary: number;
  deliveriesCompleted: number;
  onTimeRate: number;
  rating: number;
}

export type TripStatus =
  | "Planned"
  | "Assigned"
  | "Dispatched"
  | "In Transit"
  | "Completed";

export interface Trip {
  id: string;
  shipmentIds: string[];
  vehicleId: string;
  vehicleReg: string;
  driverId: string;
  driverName: string;
  origin: string;
  destination: string;
  plannedDistanceKm: number;
  actualDistanceKm: number;
  departureDate: string;
  expectedArrival: string;
  actualArrival: string | null;
  fuelExpenses: number;
  tollExpenses: number;
  otherExpenses: number;
  status: TripStatus;
}

export type WarehouseStatus = "Active" | "Maintenance" | "Full";

export interface WarehouseActivity {
  id: string;
  timestamp: string;
  type: "Receiving" | "Putaway" | "Picking" | "Packing" | "Dispatch" | "Transfer";
  reference: string;
  sku: string;
  quantity: number;
  operator: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  city: string;
  state: string;
  manager: string;
  totalCapacitySqFt: number;
  usedCapacitySqFt: number;
  status: WarehouseStatus;
  dockCount: number;
  lastAuditDate: string;
  activities: WarehouseActivity[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  description: string;
  unit: string;
  availableQty: number;
  reservedQty: number;
  minStock: number;
  warehouseId: string;
  warehouseName: string;
  unitCost: number;
  batchNumber: string;
  lastUpdated: string;
}

export type StockMovementType =
  | "Stock In"
  | "Stock Out"
  | "Transfer"
  | "Adjustment";

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  sku: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  type: StockMovementType;
  quantity: number;
  reference: string;
  notes: string;
  performedBy: string;
}

export interface RouteStop {
  id: string;
  city: string;
  distanceFromPrevKm: number;
  etaHours: number;
}

export interface RoutePlan {
  id: string;
  name: string;
  origin: string;
  destination: string;
  stops: RouteStop[];
  vehicleId: string | null;
  vehicleReg: string | null;
  driverId: string | null;
  driverName: string | null;
  plannedDistanceKm: number;
  estimatedHours: number;
  estimatedFuelLiters: number;
  status: "Active" | "Scheduled" | "Completed" | "Draft";
}

export interface Customer {
  id: string;
  name: string;
  industry: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  billingAddress: string;
  shippingAddress: string;
  city: string;
  state: string;
  creditLimit: number;
  totalRevenue: number;
  outstandingBalance: number;
  status: "Active" | "Inactive";
  notes: string;
}

export type VendorCategory =
  | "Fuel"
  | "Fleet Maintenance"
  | "Packaging"
  | "3PL Carrier"
  | "Warehouse Equipment"
  | "IT & Telematics";

export interface Vendor {
  id: string;
  name: string;
  category: VendorCategory;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  state: string;
  outstandingAmount: number;
  rating: number;
  status: "Active" | "Inactive";
}

export interface PurchaseRequisition {
  id: string;
  requestedBy: string;
  department: string;
  date: string;
  itemSummary: string;
  estimatedCost: number;
  priority: "Normal" | "Urgent";
  status: "Requisition" | "Approved" | "Converted to PO" | "Rejected";
}

export interface PurchaseOrder {
  id: string;
  vendorId: string;
  vendorName: string;
  requisitionId: string | null;
  orderDate: string;
  expectedDate: string;
  itemsSummary: string;
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  status:
    | "Draft"
    | "Approved"
    | "Ordered"
    | "Goods Received"
    | "Completed"
    | "Cancelled";
}

export interface InvoiceLineItem {
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface InvoicePayment {
  id: string;
  date: string;
  amount: number;
  mode: "NEFT" | "RTGS" | "UPI" | "Cheque";
  reference: string;
}

export type InvoiceStatus =
  | "Draft"
  | "Sent"
  | "Partially Paid"
  | "Paid"
  | "Overdue"
  | "Cancelled";

export interface Invoice {
  id: string;
  customerId: string;
  customerName: string;
  customerGstin: string;
  shipmentId: string | null;
  issueDate: string;
  dueDate: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  cgst: number;
  sgst: number;
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  payments: InvoicePayment[];
}

export type ExpenseCategory =
  | "Fuel"
  | "Driver"
  | "Maintenance"
  | "Toll"
  | "Warehouse"
  | "Other Operational";

export interface Expense {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  referenceId: string;
  vendorName: string;
  submittedBy: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface LedgerEntry {
  id: string;
  date: string;
  voucherNo: string;
  accountName: string;
  accountType: "Asset" | "Liability" | "Revenue" | "Expense";
  description: string;
  debit: number;
  credit: number;
  reference: string;
}

export interface Employee {
  id: string;
  fullName: string;
  department:
    | "Operations"
    | "Fleet"
    | "Warehouse"
    | "Finance"
    | "HR"
    | "Customer Service"
    | "Procurement";
  designation: string;
  email: string;
  phone: string;
  joiningDate: string;
  salary: number;
  attendanceStatus: "Present" | "On Leave" | "Absent";
  leaveBalance: number;
  status: "Active" | "Inactive";
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  leaveType: "Casual" | "Sick" | "Earned";
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
}

export type DocumentCategory =
  | "Vehicle Documents"
  | "Driver Licences"
  | "Shipment Documents"
  | "Invoices"
  | "Purchase Orders"
  | "Insurance Documents"
  | "Warehouse Documents";

export interface DocumentRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  entityId: string;
  entityName: string;
  issueDate: string;
  expiryDate: string | null;
  status: "Valid" | "Expiring Soon" | "Expired";
  fileName: string;
}

export interface NotificationItem {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  severity: "info" | "warning" | "danger";
  module: string;
  read: boolean;
  href: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  role: UserRole;
  action: string;
  module: string;
  entityId: string;
  details: string;
}

export type UserRole =
  | "Super Admin"
  | "Operations Manager"
  | "Fleet Manager"
  | "Warehouse Manager"
  | "Finance Manager"
  | "HR Manager"
  | "Dispatcher"
  | "Customer Service";

export interface Branch {
  id: string;
  name: string;
  city: string;
  code: string;
  manager: string;
  active: boolean;
}

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branch: string;
  status: "Active" | "Inactive";
}

export interface ErpSettings {
  companyName: string;
  gstin: string;
  pan: string;
  address: string;
  phone: string;
  email: string;
  currency: "INR";
  gstRate: number;
  language: "en" | "ar" | "fr" | "es" | "hi";
  theme: "light" | "dark";
  activeRole: UserRole;
  activeUserName: string;
  notificationsEnabled: boolean;
  autoApproveLowExpenses: boolean;
  defaultPageSize: number;
  branches: Branch[];
  users: SystemUser[];
}
