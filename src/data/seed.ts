import type {
  AuditLog,
  Customer,
  DocumentRecord,
  Driver,
  Employee,
  ErpSettings,
  Expense,
  ExpenseCategory,
  Invoice,
  InvoiceStatus,
  LeaveRequest,
  LedgerEntry,
  NotificationItem,
  Order,
  OrderStatus,
  OrderType,
  Product,
  PurchaseOrder,
  PurchaseRequisition,
  RoutePlan,
  Shipment,
  ShipmentStatus,
  ShipmentType,
  StockMovement,
  TransportMode,
  Trip,
  TripStatus,
  Vehicle,
  VehicleCategory,
  VehicleStatus,
  Vendor,
  VendorCategory,
  Warehouse,
} from "@/types/erp";

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261230);

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, "0");
}

function addDays(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const CITIES = [
  { city: "Riyadh", state: "Riyadh Province, KSA", code: "RYD", hub: "Al-Sulay Logistics Park, Riyadh" },
  { city: "Jeddah", state: "Makkah Province, KSA", code: "JED", hub: "Jeddah Islamic Port Freight Zone" },
  { city: "Dammam", state: "Eastern Province, KSA", code: "DMM", hub: "King Abdulaziz Port Terminal, Dammam" },
  { city: "Jubail", state: "Eastern Province, KSA", code: "JUB", hub: "Jubail Industrial Logistics Hub" },
  { city: "Yanbu", state: "Madinah Province, KSA", code: "YNB", hub: "Yanbu Commercial Port Corridor" },
  { city: "Madinah", state: "Madinah Province, KSA", code: "MED", hub: "Madinah Dry Port Logistics Park" },
  { city: "Mumbai", state: "Maharashtra", code: "MH", hub: "JNPT Logistics Park, Navi Mumbai" },
  { city: "Delhi NCR", state: "Haryana", code: "HR", hub: "IMT Manesar Freight Hub, Gurugram" },
  { city: "Bengaluru", state: "Karnataka", code: "KA", hub: "Nelamangala Industrial Corridor" },
  { city: "Chennai", state: "Tamil Nadu", code: "TN", hub: "Sriperumbudur Logistics Zone" },
  { city: "Pune", state: "Maharashtra", code: "MH", hub: "Chakan MIDC Phase II" },
  { city: "Ahmedabad", state: "Gujarat", code: "GJ", hub: "Sanand GIDC Freight Terminal" },
];

const FIRST_NAMES = [
  "Tariq", "Ahsan", "Zainab", "Fatima", "Imran", "Bilal", "Omar", "Yusuf",
  "Salman", "Nadia", "Rajesh", "Priya", "Vikram", "Ananya", "Suresh", "Deepak",
  "Gurpreet", "Harpreet", "David", "Maria", "Joseph", "Karthik", "Sneha", "Kavita",
  "Arjun", "Rohan", "Nitin", "Harish", "Meera", "Pooja",
];

const LAST_NAMES = [
  "Al-Mansoor", "Khan", "Siddiqui", "Qureshi", "Ansari", "Farooq", "Shaikh", "Mirza",
  "Hussain", "Begum", "Sharma", "Patel", "Nair", "Reddy", "Iyer", "Singh",
  "Kaur", "Gill", "Thomas", "Fernandes", "Mathew", "Deshmukh", "Kulkarni", "Banerjee",
];

const COMPANY_PREFIXES = [
  "Al-Noor", "Crescent", "Bharat", "Deccan", "Sahara", "Barakah", "Hindustan", "Indus",
  "Meridian", "Apex", "Vanguard", "Surya", "Navaratna", "Kaveri", "Narmada", "Premier",
  "Zenith", "Trident", "Sterling", "Continental", "Medina", "Safa", "United", "Eastern",
  "National",
];

const COMPANY_SUFFIXES = [
  "Manufacturing Ltd.", "Industries Pvt. Ltd.", "Pharma Corp", "Auto Components Ltd.",
  "Textiles & Apparels", "Electronics India", "Agro Foods Pvt. Ltd.", "Chemicals Ltd.",
  "Consumer Goods", "Steel & Alloys", "Engineering Works", "Retail Supply Co.",
];

const INDUSTRIES = [
  "Automotive", "Pharmaceuticals", "FMCG", "Electronics", "Textiles",
  "Chemicals", "Industrial Machinery", "Steel & Metals", "Retail", "Agro-Processing",
];

export interface SeedDataset {
  warehouses: Warehouse[];
  drivers: Driver[];
  vehicles: Vehicle[];
  customers: Customer[];
  vendors: Vendor[];
  products: Product[];
  stockMovements: StockMovement[];
  shipments: Shipment[];
  orders: Order[];
  trips: Trip[];
  routes: RoutePlan[];
  invoices: Invoice[];
  requisitions: PurchaseRequisition[];
  purchaseOrders: PurchaseOrder[];
  expenses: Expense[];
  employees: Employee[];
  leaveRequests: LeaveRequest[];
  ledgerEntries: LedgerEntry[];
  documents: DocumentRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLog[];
  settings: ErpSettings;
}

export function generateSeedDataset(): SeedDataset {
  const today = "2026-12-30";

  // 1. Warehouses (10)
  const warehouseConfigs = [
    { name: "Riyadh Al-Sulay Central Hub", city: "Riyadh", state: "Riyadh Province, KSA", cap: 210000, used: 168000, docks: 28 },
    { name: "Jeddah Islamic Port Terminal", city: "Jeddah", state: "Makkah Province, KSA", cap: 185000, used: 149850, docks: 24 },
    { name: "Dammam Eastern Logistics Park", city: "Dammam", state: "Eastern Province, KSA", cap: 160000, used: 124800, docks: 20 },
    { name: "Jubail Industrial Cold Hub", city: "Jubail", state: "Eastern Province, KSA", cap: 120000, used: 93600, docks: 16 },
    { name: "Mumbai JNPT Central Hub", city: "Mumbai", state: "Maharashtra", cap: 180000, used: 148500, docks: 24 },
    { name: "Delhi NCR Manesar Depot", city: "Delhi NCR", state: "Haryana", cap: 165000, used: 138600, docks: 20 },
    { name: "Bengaluru Nelamangala Hub", city: "Bengaluru", state: "Karnataka", cap: 125000, used: 97500, docks: 16 },
    { name: "Chennai Sriperumbudur DC", city: "Chennai", state: "Tamil Nadu", cap: 130000, used: 101400, docks: 16 },
    { name: "Pune Chakan Auto Warehouse", city: "Pune", state: "Maharashtra", cap: 110000, used: 89100, docks: 14 },
    { name: "Ahmedabad Sanand Terminal", city: "Ahmedabad", state: "Gujarat", cap: 115000, used: 82800, docks: 12 },
  ];

  const warehouses: Warehouse[] = warehouseConfigs.map((w, i) => ({
    id: `WH-${pad(i + 1, 2)}`,
    name: w.name,
    location: `${w.city} Logistics Corridor, Plot ${10 + i * 4}`,
    city: w.city,
    state: w.state,
    manager: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    totalCapacitySqFt: w.cap,
    usedCapacitySqFt: w.used,
    status: i === 8 ? "Maintenance" : "Active",
    dockCount: w.docks,
    lastAuditDate: addDays(today, -randInt(5, 45)),
    activities: [
      {
        id: `WACT-${i + 1}-1`,
        timestamp: `${today}T09:15:00`,
        type: "Receiving",
        reference: `GRN-2026-${pad(100 + i, 4)}`,
        sku: `SKU-${pad(i * 10 + 1, 4)}`,
        quantity: randInt(40, 220),
        operator: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      },
      {
        id: `WACT-${i + 1}-2`,
        timestamp: `${today}T11:40:00`,
        type: "Dispatch",
        reference: `SHP-2026-${pad(480 + i, 4)}`,
        sku: `SKU-${pad(i * 10 + 2, 4)}`,
        quantity: randInt(20, 120),
        operator: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      },
    ],
  }));

  // 2. Drivers (60)
  const drivers: Driver[] = Array.from({ length: 60 }, (_, i) => {
    const cityObj = CITIES[i % CITIES.length];
    const isExpiring = i === 3 || i === 14 || i === 29;
    const isExpired = i === 7;
    const licenceExpiry = isExpired
      ? addDays(today, -12)
      : isExpiring
        ? addDays(today, randInt(6, 24))
        : addDays(today, randInt(120, 900));

    return {
      id: `DRV-${pad(i + 1, 3)}`,
      fullName: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`,
      phone: `+91 98${pad(randInt(10000000, 99999999), 8)}`,
      email: `driver.${i + 1}@logiflow.io`,
      address: `Sector ${randInt(1, 24)}, ${cityObj.city}, ${cityObj.state}`,
      licenceNumber: `${cityObj.code}-${pad(randInt(1, 45), 2)}-201${randInt(5, 9)}00${pad(randInt(1000, 9999), 4)}`,
      licenceExpiry,
      assignedVehicleId: null,
      assignedVehicleReg: null,
      employmentStatus: i % 15 === 0 ? "On Leave" : i % 29 === 0 ? "Inactive" : i < 32 ? "On Trip" : "Active",
      joiningDate: addDays("2021-01-01", randInt(30, 1600)),
      emergencyContact: `+91 97${pad(randInt(10000000, 99999999), 8)}`,
      salary: randInt(24, 42) * 1000,
      deliveriesCompleted: randInt(45, 420),
      onTimeRate: Number((88 + rand() * 11).toFixed(1)),
      rating: Number((4.1 + rand() * 0.85).toFixed(1)),
    };
  });

  // 3. Vehicles (50)
  const vehicleCategories: VehicleCategory[] = [
    "Heavy Trucks",
    "Light Commercial Vehicles",
    "Trailers",
    "Refrigerated Vehicles",
    "Container Trucks",
    "Delivery Vans",
  ];
  const manufacturers = [
    { make: "Tata Motors", models: ["Prima 5530.S", "Signa 4825.TK", "Ultra T.16", "Ace Gold"] },
    { make: "Ashok Leyland", models: ["AVTR 4825", "Ecomet 1615", "Boss 1920", "Dost+"] },
    { make: "BharatBenz", models: ["5528TT", "3523R", "1617R", "2823C"] },
    { make: "Mahindra", models: ["Blazo X 49", "Furio 14", "Jayo", "Bolero Pik-Up"] },
    { make: "Eicher", models: ["Pro 6048", "Pro 3015", "Pro 2095XP", "Pro 2049"] },
  ];
  const vehicleStatuses: VehicleStatus[] = [
    "In Transit",
    "In Transit",
    "Available",
    "Assigned",
    "Maintenance",
    "Available",
  ];

  const vehicles: Vehicle[] = Array.from({ length: 50 }, (_, i) => {
    const cityObj = CITIES[i % CITIES.length];
    const mfg = manufacturers[i % manufacturers.length];
    const category = vehicleCategories[i % vehicleCategories.length];
    const reg = `${cityObj.code}-${pad((i % 20) + 1, 2)}-${String.fromCharCode(65 + (i % 10))}${String.fromCharCode(65 + ((i * 3) % 10))}-${1000 + i * 17}`;
    const driver = i < 42 ? drivers[i] : null;
    const status: VehicleStatus = i === 4 || i === 18 || i === 33 || i === 44
      ? "Maintenance"
      : i === 49
        ? "Inactive"
        : vehicleStatuses[i % vehicleStatuses.length];

    const insExpiring = i === 2 || i === 16 || i === 31;
    const fitExpiring = i === 5 || i === 22;
    const insuranceExpiry = insExpiring ? addDays(today, randInt(4, 19)) : addDays(today, randInt(45, 340));
    const fitnessExpiry = fitExpiring ? addDays(today, randInt(5, 21)) : addDays(today, randInt(60, 400));
    const pollutionExpiry = addDays(today, randInt(25, 180));

    if (driver) {
      driver.assignedVehicleId = `VEH-${pad(i + 1, 3)}`;
      driver.assignedVehicleReg = reg;
    }

    return {
      id: `VEH-${pad(i + 1, 3)}`,
      registrationNumber: reg,
      category,
      manufacturer: mfg.make,
      model: mfg.models[i % mfg.models.length],
      year: 2020 + (i % 6),
      capacityTons: category === "Delivery Vans" ? 1.5 : category === "Light Commercial Vehicles" ? 4.5 : category === "Trailers" ? 35 : 22,
      fuelType: i % 11 === 0 ? "CNG" : i % 19 === 0 ? "Electric" : "Diesel",
      mileageKm: randInt(28000, 245000),
      assignedDriverId: driver ? driver.id : null,
      assignedDriverName: driver ? driver.fullName : null,
      insuranceExpiry,
      fitnessExpiry,
      pollutionExpiry,
      lastServiceDate: addDays(today, -randInt(15, 95)),
      nextServiceDate: addDays(today, randInt(10, 75)),
      status,
      maintenanceHistory: [
        {
          id: `MNT-${i + 1}-1`,
          date: addDays(today, -randInt(20, 90)),
          type: "Scheduled Preventive Service",
          cost: randInt(8500, 24500),
          notes: "Engine oil, brake pads, and axle alignment inspected.",
        },
      ],
      fuelLogs: [
        {
          id: `FUL-${i + 1}-1`,
          date: addDays(today, -randInt(1, 10)),
          liters: randInt(120, 320),
          cost: randInt(11000, 29500),
          odometer: randInt(40000, 180000),
        },
      ],
    };
  });

  // 4. Customers (100)
  const customers: Customer[] = Array.from({ length: 100 }, (_, i) => {
    const cityObj = CITIES[i % CITIES.length];
    const name = `${COMPANY_PREFIXES[i % COMPANY_PREFIXES.length]} ${COMPANY_SUFFIXES[(i * 7) % COMPANY_SUFFIXES.length]}`;
    const contact = `${FIRST_NAMES[(i * 2) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 5) % LAST_NAMES.length]}`;
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
    return {
      id: `CUS-${pad(i + 1, 3)}`,
      name,
      industry: INDUSTRIES[i % INDUSTRIES.length],
      contactPerson: contact,
      phone: `+91 99${pad(randInt(10000000, 99999999), 8)}`,
      email: `logistics@${slug}${i + 1}.in`,
      gstin: `${pad((i % 28) + 1, 2)}AABC${String.fromCharCode(65 + (i % 26))}${pad(1000 + i, 4)}B1Z${(i % 9) + 1}`,
      billingAddress: `Plot ${12 + i}, Industrial Estate, ${cityObj.city}, ${cityObj.state}`,
      shippingAddress: `${cityObj.hub}, ${cityObj.city}, ${cityObj.state}`,
      city: cityObj.city,
      state: cityObj.state,
      creditLimit: randInt(5, 50) * 100000,
      totalRevenue: 0,
      outstandingBalance: 0,
      status: i % 24 === 0 ? "Inactive" : "Active",
      notes: "Enterprise freight & warehousing contract client.",
    };
  });

  // 5. Vendors (25)
  const vendorCategories: VendorCategory[] = [
    "Fuel",
    "Fleet Maintenance",
    "Packaging",
    "3PL Carrier",
    "Warehouse Equipment",
    "IT & Telematics",
  ];
  const vendors: Vendor[] = Array.from({ length: 25 }, (_, i) => {
    const cityObj = CITIES[i % CITIES.length];
    const cat = vendorCategories[i % vendorCategories.length];
    return {
      id: `VND-${pad(i + 1, 3)}`,
      name: `${COMPANY_PREFIXES[(i * 3) % COMPANY_PREFIXES.length]} ${cat} Solutions`,
      category: cat,
      contactPerson: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`,
      phone: `+91 96${pad(randInt(10000000, 99999999), 8)}`,
      email: `accounts@vendor${i + 1}.in`,
      gstin: `${pad((i % 28) + 1, 2)}AAACV${pad(2000 + i, 4)}K1Z5`,
      city: cityObj.city,
      state: cityObj.state,
      outstandingAmount: randInt(0, 45) * 10000,
      rating: Number((3.8 + rand() * 1.1).toFixed(1)),
      status: i === 23 ? "Inactive" : "Active",
    };
  });

  // 6. Products / Inventory (100)
  const productCategories = [
    "Automotive Parts",
    "Pharmaceuticals",
    "FMCG & Packaged",
    "Industrial Bearings",
    "Electrical Switchgear",
    "Packaging Materials",
    "Cold Chain Produce",
    "Textile Rolls",
  ];
  const productNames = [
    "Heavy Duty Brake Assembly",
    "Sterile Saline Carton (24x500ml)",
    "Corrugated Master Carton 5-Ply",
    "SKF Industrial Roller Bearing",
    "415V Distribution Switchgear",
    "HDPE Stretch Wrap Film 500mm",
    "Chilled Vaccine Thermal Box",
    "Combed Cotton Yarn Pallet",
    "Hydraulic Hose Kit 20m",
    "LED High-Bay Warehouse Luminaire",
  ];

  const products: Product[] = Array.from({ length: 100 }, (_, i) => {
    const wh = warehouses[i % warehouses.length];
    const minStock = randInt(25, 80);
    const isLow = i % 13 === 0;
    const availableQty = isLow ? randInt(4, minStock - 5) : randInt(minStock + 20, 650);
    return {
      id: `PRD-${pad(i + 1, 3)}`,
      sku: `SKU-${pad(1001 + i, 4)}`,
      name: `${productNames[i % productNames.length]} — Type ${String.fromCharCode(65 + (i % 6))}`,
      category: productCategories[i % productCategories.length],
      description: "Standardized enterprise logistics inventory SKU.",
      unit: i % 4 === 0 ? "Pallets" : i % 3 === 0 ? "Boxes" : "Units",
      availableQty,
      reservedQty: randInt(0, Math.min(40, availableQty)),
      minStock,
      warehouseId: wh.id,
      warehouseName: wh.name,
      unitCost: randInt(350, 14500),
      batchNumber: `BCH-2026-${pad(100 + i, 3)}`,
      lastUpdated: addDays(today, -randInt(0, 14)),
    };
  });

  const stockMovements: StockMovement[] = Array.from({ length: 40 }, (_, i) => {
    const prd = products[i % products.length];
    const types = ["Stock In", "Stock Out", "Transfer", "Adjustment"] as const;
    return {
      id: `MOV-${pad(i + 1, 4)}`,
      date: addDays(today, -randInt(0, 30)),
      productId: prd.id,
      sku: prd.sku,
      productName: prd.name,
      warehouseId: prd.warehouseId,
      warehouseName: prd.warehouseName,
      type: types[i % types.length],
      quantity: randInt(10, 95),
      reference: `REF-${pad(500 + i, 4)}`,
      notes: "Verified at warehouse receiving dock.",
      performedBy: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    };
  });

  // 7. Shipments (500)
  const shipmentStatusesWeighted: ShipmentStatus[] = [
    "Delivered", "Delivered", "Delivered", "Delivered", "Delivered",
    "In Transit", "In Transit", "In Transit",
    "Picked Up", "Confirmed", "Booked", "At Warehouse",
    "Out for Delivery", "Delayed", "Cancelled",
  ];
  const shipmentTypes: ShipmentType[] = [
    "FTL", "LTL", "Express", "Cold Chain", "Container", "Air Freight",
  ];
  const transportModes: TransportMode[] = ["Road", "Road", "Road", "Rail", "Air", "Multimodal"];
  const cargoTypes = [
    "Automotive Spare Parts",
    "Pharmaceutical Cold Consignment",
    "Industrial Electrical Equipment",
    "FMCG Retail Cartons",
    "Textile & Apparel Bales",
    "Precision CNC Components",
    "Packaged Agro Commodities",
    "Steel Coils & Fasteners",
  ];

  const shipments: Shipment[] = Array.from({ length: 500 }, (_, i) => {
    const customer = customers[i % customers.length];
    const vehicle = vehicles[i % vehicles.length];
    const driver = drivers[i % drivers.length];
    const originObj = CITIES[i % CITIES.length];
    const destObj = CITIES[(i + 3 + (i % 5)) % CITIES.length];

    // Spread booking dates over Jul 2026 - Dec 2026
    const daysAgo = Math.floor((499 - i) * 0.36);
    const bookingDate = addDays(today, -daysAgo);
    const expectedPickup = addDays(bookingDate, 1);
    const expectedDelivery = addDays(bookingDate, randInt(2, 7));

    const status = shipmentStatusesWeighted[(i * 7 + randInt(0, 2)) % shipmentStatusesWeighted.length];
    const actualDelivery = status === "Delivered" ? addDays(expectedDelivery, randInt(-1, 1)) : null;

    const freightCharges = randInt(12, 95) * 1000;
    const additionalCharges = randInt(1, 8) * 500;
    const insurance = Math.round(freightCharges * 0.02);
    const subtotal = freightCharges + additionalCharges + insurance;
    const tax = Math.round(subtotal * 0.18);
    const totalAmount = subtotal + tax;

    const paymentStatus =
      status === "Cancelled"
        ? "Unpaid"
        : status === "Delivered"
          ? i % 5 === 0
            ? "Partially Paid"
            : "Paid"
          : i % 3 === 0
            ? "Paid"
            : "Unpaid";

    const id = `SHP-2026-${pad(i + 1, 4)}`;

    if (status !== "Cancelled") {
      customer.totalRevenue += totalAmount;
    }

    return {
      id,
      customerId: customer.id,
      customerName: customer.name,
      bookingDate,
      origin: originObj.city,
      destination: destObj.city,
      pickupAddress: `${originObj.hub}, ${originObj.city}`,
      deliveryAddress: `${destObj.hub}, ${destObj.city}`,
      shipmentType: shipmentTypes[i % shipmentTypes.length],
      cargoDescription: cargoTypes[i % cargoTypes.length],
      weightKg: randInt(450, 18500),
      volumeCbm: Number((4 + rand() * 42).toFixed(1)),
      packages: randInt(8, 240),
      transportMode: transportModes[i % transportModes.length],
      vehicleId: vehicle.id,
      vehicleReg: vehicle.registrationNumber,
      driverId: driver.id,
      driverName: driver.fullName,
      expectedPickup,
      expectedDelivery,
      actualDelivery,
      freightCharges,
      additionalCharges,
      insurance,
      tax,
      totalAmount,
      paymentStatus,
      status,
      documents: [
        { id: `SDOC-${i + 1}-1`, name: `Lorry Receipt (${id})`, type: "LR / Consignment Note", date: bookingDate },
        { id: `SDOC-${i + 1}-2`, name: `E-Way Bill #${341000000000 + i}`, type: "GST E-Way Bill", date: bookingDate },
      ],
      history: [
        {
          id: `SHIST-${i + 1}-1`,
          timestamp: `${bookingDate}T10:00:00`,
          status: "Booked",
          location: originObj.city,
          note: "Shipment booked and consignment note generated.",
          updatedBy: "Operations Desk",
        },
        ...(status !== "Booked"
          ? [
              {
                id: `SHIST-${i + 1}-2`,
                timestamp: `${expectedPickup}T14:30:00`,
                status,
                location: status === "Delivered" ? destObj.city : originObj.city,
                note:
                  status === "Delivered"
                    ? "POD signed and delivery confirmed at destination hub."
                    : status === "Delayed"
                      ? "Transit delay reported due to highway congestion."
                      : `Shipment updated to ${status}.`,
                updatedBy: driver.fullName,
              },
            ]
          : []),
      ],
    };
  });

  // 8. Orders (120)
  const orderTypes: OrderType[] = ["Sales Order", "Transport Order", "Delivery Order", "Purchase Order"];
  const orderStatuses: OrderStatus[] = ["Draft", "Submitted", "Approved", "Shipment Created", "Completed"];
  const orders: Order[] = Array.from({ length: 120 }, (_, i) => {
    const customer = customers[i % customers.length];
    const origin = CITIES[i % CITIES.length].city;
    const destination = CITIES[(i + 4) % CITIES.length].city;
    const status = orderStatuses[i % orderStatuses.length];
    const linkedShipment = status === "Shipment Created" || status === "Completed" ? shipments[i].id : null;
    return {
      id: `ORD-2026-${pad(i + 1, 4)}`,
      orderType: orderTypes[i % orderTypes.length],
      customerId: customer.id,
      partyName: customer.name,
      orderDate: addDays(today, -randInt(1, 90)),
      expectedDate: addDays(today, randInt(1, 14)),
      origin,
      destination,
      itemsCount: randInt(2, 45),
      totalAmount: randInt(25, 320) * 1000,
      status,
      linkedShipmentId: linkedShipment,
      notes: "Standard enterprise logistics order.",
    };
  });

  // 9. Trips (60)
  const tripStatuses: TripStatus[] = ["Planned", "Assigned", "Dispatched", "In Transit", "Completed"];
  const trips: Trip[] = Array.from({ length: 60 }, (_, i) => {
    const shp = shipments[440 + i];
    const status = tripStatuses[i % tripStatuses.length];
    const plannedDist = randInt(280, 1850);
    return {
      id: `TRP-2026-${pad(i + 1, 4)}`,
      shipmentIds: [shp.id],
      vehicleId: shp.vehicleId,
      vehicleReg: shp.vehicleReg,
      driverId: shp.driverId,
      driverName: shp.driverName,
      origin: shp.origin,
      destination: shp.destination,
      plannedDistanceKm: plannedDist,
      actualDistanceKm: status === "Completed" ? plannedDist + randInt(-15, 35) : Math.round(plannedDist * 0.6),
      departureDate: shp.expectedPickup,
      expectedArrival: shp.expectedDelivery,
      actualArrival: status === "Completed" ? shp.expectedDelivery : null,
      fuelExpenses: randInt(6, 32) * 1000,
      tollExpenses: randInt(12, 55) * 100,
      otherExpenses: randInt(5, 25) * 100,
      status,
    };
  });

  // 10. Route Plans (15)
  const routes: RoutePlan[] = Array.from({ length: 15 }, (_, i) => {
    const o = CITIES[i % CITIES.length];
    const mid = CITIES[(i + 2) % CITIES.length];
    const d = CITIES[(i + 5) % CITIES.length];
    const veh = vehicles[i];
    const drv = drivers[i];
    const d1 = randInt(220, 680);
    const d2 = randInt(240, 720);
    const totalDist = d1 + d2;
    return {
      id: `RTE-${pad(i + 1, 3)}`,
      name: `${o.city} — ${d.city} Express Corridor`,
      origin: o.city,
      destination: d.city,
      stops: [
        { id: `STP-${i}-1`, city: o.city, distanceFromPrevKm: 0, etaHours: 0 },
        { id: `STP-${i}-2`, city: mid.city, distanceFromPrevKm: d1, etaHours: Math.round(d1 / 48) },
        { id: `STP-${i}-3`, city: d.city, distanceFromPrevKm: d2, etaHours: Math.round(d2 / 48) },
      ],
      vehicleId: veh.id,
      vehicleReg: veh.registrationNumber,
      driverId: drv.id,
      driverName: drv.fullName,
      plannedDistanceKm: totalDist,
      estimatedHours: Math.round(totalDist / 48),
      estimatedFuelLiters: Math.round(totalDist / 3.8),
      status: i < 8 ? "Active" : i < 12 ? "Scheduled" : "Completed",
    };
  });

  // 11. Invoices (100) — totals strictly match line items + 18% GST
  const invoiceStatuses: InvoiceStatus[] = [
    "Paid", "Paid", "Paid", "Sent", "Partially Paid", "Overdue", "Draft",
  ];
  const invoices: Invoice[] = Array.from({ length: 100 }, (_, i) => {
    const shp = shipments[400 + i];
    const customer = customers.find((c) => c.id === shp.customerId) ?? customers[i % customers.length];
    const lineItems = [
      {
        description: `Freight Charges (${shp.origin} to ${shp.destination}) — ${shp.id}`,
        qty: 1,
        rate: shp.freightCharges,
        amount: shp.freightCharges,
      },
      {
        description: "Handling, Documentation & Transit Insurance",
        qty: 1,
        rate: shp.additionalCharges + shp.insurance,
        amount: shp.additionalCharges + shp.insurance,
      },
    ];
    const subtotal = lineItems.reduce((acc, item) => acc + item.amount, 0);
    const cgst = Math.round(subtotal * 0.09);
    const sgst = Math.round(subtotal * 0.09);
    const totalAmount = subtotal + cgst + sgst;
    const status = invoiceStatuses[i % invoiceStatuses.length];
    const paidAmount =
      status === "Paid"
        ? totalAmount
        : status === "Partially Paid"
          ? Math.round(totalAmount * 0.5)
          : 0;

    if (status !== "Draft" && status !== "Cancelled") {
      customer.outstandingBalance += totalAmount - paidAmount;
    }

    return {
      id: `INV-2026-${pad(i + 1, 4)}`,
      customerId: customer.id,
      customerName: customer.name,
      customerGstin: customer.gstin,
      shipmentId: shp.id,
      issueDate: shp.bookingDate,
      dueDate: addDays(shp.bookingDate, 30),
      lineItems,
      subtotal,
      cgst,
      sgst,
      totalAmount,
      paidAmount,
      status,
      payments:
        paidAmount > 0
          ? [
              {
                id: `PAY-${i + 1}`,
                date: addDays(shp.bookingDate, 12),
                amount: paidAmount,
                mode: i % 2 === 0 ? "NEFT" : "RTGS",
                reference: `UTR2026${pad(100000 + i, 6)}`,
              },
            ]
          : [],
    };
  });

  // 12. Purchase Requisitions (30) & Purchase Orders (100)
  const requisitions: PurchaseRequisition[] = Array.from({ length: 30 }, (_, i) => ({
    id: `PR-2026-${pad(i + 1, 3)}`,
    requestedBy: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    department: i % 2 === 0 ? "Fleet" : "Warehouse",
    date: addDays(today, -randInt(2, 45)),
    itemSummary: i % 3 === 0 ? "Heavy Truck Radial Tyres (Set of 12)" : i % 3 === 1 ? "Pallet Racking & Barcode Scanners" : "Diesel Fuel Bulk Allocation",
    estimatedCost: randInt(25, 240) * 1000,
    priority: i % 5 === 0 ? "Urgent" : "Normal",
    status: i < 10 ? "Requisition" : i < 20 ? "Approved" : "Converted to PO",
  }));

  const poStatuses: PurchaseOrder["status"][] = [
    "Completed", "Completed", "Goods Received", "Ordered", "Approved", "Draft",
  ];
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 100 }, (_, i) => {
    const vnd = vendors[i % vendors.length];
    const subtotal = randInt(18, 220) * 1000;
    const gstAmount = Math.round(subtotal * 0.18);
    return {
      id: `PO-2026-${pad(i + 1, 4)}`,
      vendorId: vnd.id,
      vendorName: vnd.name,
      requisitionId: i < 10 ? requisitions[20 + i].id : null,
      orderDate: addDays(today, -randInt(1, 120)),
      expectedDate: addDays(today, randInt(1, 20)),
      itemsSummary: `${vnd.category} — Supply Batch #${pad(i + 1, 3)}`,
      subtotal,
      gstAmount,
      totalAmount: subtotal + gstAmount,
      status: poStatuses[i % poStatuses.length],
    };
  });

  // 13. Expenses (200)
  const expenseCategories: ExpenseCategory[] = [
    "Fuel", "Driver", "Maintenance", "Toll", "Warehouse", "Other Operational",
  ];
  const expenses: Expense[] = Array.from({ length: 200 }, (_, i) => {
    const cat = expenseCategories[i % expenseCategories.length];
    const vnd = vendors[i % vendors.length];
    return {
      id: `EXP-2026-${pad(i + 1, 4)}`,
      date: addDays(today, -randInt(0, 150)),
      category: cat,
      description: `${cat} operational expense — ${cat === "Fuel" ? "Highway Diesel Refill" : cat === "Toll" ? "FASTag Corridor Toll" : "Facility / Fleet Operations"}`,
      amount: cat === "Fuel" ? randInt(8, 28) * 1000 : cat === "Maintenance" ? randInt(5, 35) * 1000 : randInt(15, 95) * 100,
      referenceId: cat === "Warehouse" ? warehouses[i % warehouses.length].id : vehicles[i % vehicles.length].registrationNumber,
      vendorName: vnd.name,
      submittedBy: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      status: i % 10 === 0 ? "Pending" : i % 37 === 0 ? "Rejected" : "Approved",
    };
  });

  // 14. Employees (50) & Leave Requests (20)
  const departments: Employee["department"][] = [
    "Operations", "Fleet", "Warehouse", "Finance", "HR", "Customer Service", "Procurement",
  ];
  const designations: Record<Employee["department"], string> = {
    Operations: "Operations Executive",
    Fleet: "Fleet Coordinator",
    Warehouse: "Warehouse Supervisor",
    Finance: "Accounts Officer",
    HR: "HR Specialist",
    "Customer Service": "Client Account Manager",
    Procurement: "Procurement Analyst",
  };
  const employees: Employee[] = Array.from({ length: 50 }, (_, i) => {
    const dept = departments[i % departments.length];
    return {
      id: `EMP-${pad(i + 1, 3)}`,
      fullName: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 2) % LAST_NAMES.length]}`,
      department: dept,
      designation: designations[dept],
      email: `emp${pad(i + 1, 3)}@logiflow.io`,
      phone: `+91 98${pad(randInt(10000000, 99999999), 8)}`,
      joiningDate: addDays("2020-04-01", randInt(20, 1800)),
      salary: randInt(32, 115) * 1000,
      attendanceStatus: i % 12 === 0 ? "On Leave" : i % 29 === 0 ? "Absent" : "Present",
      leaveBalance: randInt(4, 18),
      status: i === 48 ? "Inactive" : "Active",
    };
  });

  const leaveRequests: LeaveRequest[] = Array.from({ length: 20 }, (_, i) => {
    const emp = employees[i];
    return {
      id: `LVR-${pad(i + 1, 3)}`,
      employeeId: emp.id,
      employeeName: emp.fullName,
      department: emp.department,
      leaveType: i % 3 === 0 ? "Casual" : i % 3 === 1 ? "Sick" : "Earned",
      fromDate: addDays(today, randInt(-5, 15)),
      toDate: addDays(today, randInt(1, 18)),
      days: randInt(1, 4),
      reason: "Personal / Medical leave request.",
      status: i < 6 ? "Pending" : i < 16 ? "Approved" : "Rejected",
    };
  });

  // 15. Double-Entry Ledger Entries (balanced pairs from first 40 invoices & 40 expenses)
  const ledgerEntries: LedgerEntry[] = [];
  invoices.slice(0, 40).forEach((inv, idx) => {
    const vNo = `JV-INV-${pad(idx + 1, 3)}`;
    ledgerEntries.push(
      {
        id: `LED-I-${idx}-1`,
        date: inv.issueDate,
        voucherNo: vNo,
        accountName: "Accounts Receivable",
        accountType: "Asset",
        description: `Freight Billing — ${inv.customerName}`,
        debit: inv.totalAmount,
        credit: 0,
        reference: inv.id,
      },
      {
        id: `LED-I-${idx}-2`,
        date: inv.issueDate,
        voucherNo: vNo,
        accountName: "Freight & Logistics Revenue",
        accountType: "Revenue",
        description: `Service Revenue — ${inv.id}`,
        debit: 0,
        credit: inv.subtotal,
        reference: inv.id,
      },
      {
        id: `LED-I-${idx}-3`,
        date: inv.issueDate,
        voucherNo: vNo,
        accountName: "Output GST Payable (18%)",
        accountType: "Liability",
        description: `CGST + SGST on ${inv.id}`,
        debit: 0,
        credit: inv.cgst + inv.sgst,
        reference: inv.id,
      }
    );
  });

  expenses.slice(0, 40).forEach((exp, idx) => {
    const vNo = `JV-EXP-${pad(idx + 1, 3)}`;
    ledgerEntries.push(
      {
        id: `LED-E-${idx}-1`,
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
        id: `LED-E-${idx}-2`,
        date: exp.date,
        voucherNo: vNo,
        accountName: "HDFC Corporate Bank A/c",
        accountType: "Asset",
        description: `Payment to ${exp.vendorName}`,
        debit: 0,
        credit: exp.amount,
        reference: exp.id,
      }
    );
  });

  // 16. Documents
  const documents: DocumentRecord[] = [
    ...vehicles.slice(0, 20).map((v, i) => ({
      id: `DOC-VEH-${pad(i + 1, 3)}`,
      title: `Comprehensive Insurance — ${v.registrationNumber}`,
      category: "Insurance Documents" as const,
      entityId: v.id,
      entityName: v.registrationNumber,
      issueDate: addDays(v.insuranceExpiry, -365),
      expiryDate: v.insuranceExpiry,
      status:
        new Date(v.insuranceExpiry) < new Date(today)
          ? ("Expired" as const)
          : new Date(v.insuranceExpiry) <= new Date(addDays(today, 30))
            ? ("Expiring Soon" as const)
            : ("Valid" as const),
      fileName: `INS_${v.registrationNumber}.pdf`,
    })),
    ...drivers.slice(0, 20).map((d, i) => ({
      id: `DOC-DRV-${pad(i + 1, 3)}`,
      title: `Commercial Driving Licence — ${d.fullName}`,
      category: "Driver Licences" as const,
      entityId: d.id,
      entityName: d.fullName,
      issueDate: addDays(d.licenceExpiry, -1825),
      expiryDate: d.licenceExpiry,
      status:
        new Date(d.licenceExpiry) < new Date(today)
          ? ("Expired" as const)
          : new Date(d.licenceExpiry) <= new Date(addDays(today, 30))
            ? ("Expiring Soon" as const)
            : ("Valid" as const),
      fileName: `DL_${d.id}.pdf`,
    })),
    ...shipments.slice(0, 15).map((s, i) => ({
      id: `DOC-SHP-${pad(i + 1, 3)}`,
      title: `Consignment Note & E-Way Bill — ${s.id}`,
      category: "Shipment Documents" as const,
      entityId: s.id,
      entityName: s.customerName,
      issueDate: s.bookingDate,
      expiryDate: null,
      status: "Valid" as const,
      fileName: `LR_${s.id}.pdf`,
    })),
  ];

  // 17. Notifications
  const notifications: NotificationItem[] = [
    {
      id: "NTF-001",
      timestamp: `${today}T09:10:00`,
      title: "Delayed Shipments Alert",
      message: "Multiple FTL consignments flagged as Delayed on Western Corridor.",
      severity: "danger",
      module: "Shipments",
      read: false,
      href: "/erp/shipments",
    },
    {
      id: "NTF-002",
      timestamp: `${today}T08:45:00`,
      title: "Vehicle Insurance Expiring",
      message: "3 commercial vehicles have insurance policies expiring within 30 days.",
      severity: "warning",
      module: "Fleet Management",
      read: false,
      href: "/erp/fleet",
    },
    {
      id: "NTF-003",
      timestamp: `${today}T08:15:00`,
      title: "Low Stock Threshold Reached",
      message: "8 warehouse SKUs are below minimum safety stock levels.",
      severity: "warning",
      module: "Inventory",
      read: false,
      href: "/erp/inventory",
    },
    {
      id: "NTF-004",
      timestamp: `${today}T07:50:00`,
      title: "Driver Licence Expired",
      message: "1 driver licence has expired and requires immediate compliance renewal.",
      severity: "danger",
      module: "Drivers",
      read: true,
      href: "/erp/drivers",
    },
  ];

  // 18. Audit Logs
  const auditLogs: AuditLog[] = [
    {
      id: "AUD-001",
      timestamp: `${today}T10:22:00`,
      user: "Tariq Al-Mansoor",
      role: "Super Admin",
      action: "System Initialized",
      module: "Settings",
      entityId: "LOGIFLOW-ERP",
      details: "Loaded enterprise dataset into LocalStorage.",
    },
    {
      id: "AUD-002",
      timestamp: `${today}T09:45:00`,
      user: "Priya Nair",
      role: "Operations Manager",
      action: "Status Updated",
      module: "Shipments",
      entityId: shipments[495].id,
      details: `Updated status to ${shipments[495].status}.`,
    },
    {
      id: "AUD-003",
      timestamp: `${today}T09:12:00`,
      user: "Imran Qureshi",
      role: "Finance Manager",
      action: "Invoice Verified",
      module: "Invoicing",
      entityId: invoices[95].id,
      details: "GST tax calculation verified (CGST 9% + SGST 9%).",
    },
  ];

  // 19. Settings
  const settings: ErpSettings = {
    companyName: "LogiFlow Logistics Pvt. Ltd.",
    gstin: "27AABCL1429B1Z5",
    pan: "AABCL1429B",
    address: "Tower B, 14th Floor, Bandra Kurla Complex, Mumbai, Maharashtra 400051",
    phone: "+91 22 4890 7200",
    email: "enterprise@logiflow.io",
    currency: "INR",
    gstRate: 18,
    language: "en",
    theme: "light",
    activeRole: "Super Admin",
    activeUserName: "Tariq Al-Mansoor",
    notificationsEnabled: true,
    autoApproveLowExpenses: false,
    defaultPageSize: 15,
    branches: [
      { id: "BR-01", name: "Riyadh Central Hub", city: "Riyadh", code: "RYD-HQ", manager: "Tariq Al-Mansoor", active: true },
      { id: "BR-02", name: "Jeddah Red Sea Gateway", city: "Jeddah", code: "JED-PT", manager: "Omar Farooq", active: true },
      { id: "BR-03", name: "Dammam Gulf Corridor", city: "Dammam", code: "DMM-ER", manager: "Bilal Ansari", active: true },
      { id: "BR-04", name: "Mumbai Western Hub", city: "Mumbai", code: "MUM-WR", manager: "Priya Nair", active: true },
      { id: "BR-05", name: "Delhi NCR Northern Hub", city: "Gurugram", code: "DEL-NR", manager: "Gurpreet Singh", active: true },
      { id: "BR-06", name: "Bengaluru Southern Hub", city: "Bengaluru", code: "BLR-SR", manager: "Karthik Rao", active: true },
    ],
    users: [
      { id: "USR-01", name: "Tariq Al-Mansoor", email: "tariq.m@logiflow.io", role: "Super Admin", branch: "Mumbai HQ", status: "Active" },
      { id: "USR-02", name: "Priya Nair", email: "priya.n@logiflow.io", role: "Operations Manager", branch: "Mumbai HQ", status: "Active" },
      { id: "USR-03", name: "Gurpreet Singh", email: "gurpreet.s@logiflow.io", role: "Fleet Manager", branch: "Delhi NCR", status: "Active" },
      { id: "USR-04", name: "Zainab Siddiqui", email: "zainab.s@logiflow.io", role: "Warehouse Manager", branch: "Mumbai HQ", status: "Active" },
      { id: "USR-05", name: "Imran Qureshi", email: "imran.q@logiflow.io", role: "Finance Manager", branch: "Mumbai HQ", status: "Active" },
      { id: "USR-06", name: "Maria Fernandes", email: "maria.f@logiflow.io", role: "HR Manager", branch: "Bengaluru", status: "Active" },
      { id: "USR-07", name: "Omar Farooq", email: "omar.f@logiflow.io", role: "Dispatcher", branch: "Ahmedabad", status: "Active" },
      { id: "USR-08", name: "Fatima Begum", email: "fatima.b@logiflow.io", role: "Customer Service", branch: "Mumbai HQ", status: "Active" },
    ],
  };

  return {
    warehouses,
    drivers,
    vehicles,
    customers,
    vendors,
    products,
    stockMovements,
    shipments,
    orders,
    trips,
    routes,
    invoices,
    requisitions,
    purchaseOrders,
    expenses,
    employees,
    leaveRequests,
    ledgerEntries,
    documents,
    notifications,
    auditLogs,
    settings,
  };
}
