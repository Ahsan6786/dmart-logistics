import Link from "next/link";

const MODULE_GROUPS = [
  {
    category: "Core Operations",
    items: [
      { name: "Overview Dashboard", href: "/erp", desc: "Real-time KPIs, shipment volumes, fleet status, and operational alerts." },
      { name: "Shipment Management", href: "/erp/shipments", desc: "500+ FTL/LTL/Express consignments with full lifecycle & cost tracking." },
      { name: "Order Management", href: "/erp/orders", desc: "Sales, Transport, Delivery, and Purchase orders with approval workflow." },
      { name: "Transport & Dispatch", href: "/erp/transport", desc: "Trip creation, vehicle/driver assignment, dispatch, and trip expenses." },
      { name: "Route Planning", href: "/erp/routes", desc: "Multi-stop corridor planning with distance, ETA, and fuel estimation." },
      { name: "Shipment Tracking", href: "/erp/tracking", desc: "Consignment timeline and milestone lookup by Shipment ID." },
    ],
  },
  {
    category: "Fleet & Warehousing",
    items: [
      { name: "Fleet Management", href: "/erp/fleet", desc: "50 commercial vehicles, service logs, fuel logs, and compliance expiry." },
      { name: "Driver Management", href: "/erp/drivers", desc: "60 drivers, licence expiry tracking, assignments, and performance." },
      { name: "Warehouse Management", href: "/erp/warehouses", desc: "10 regional hubs with capacity utilization and dock activity." },
      { name: "Inventory Management", href: "/erp/inventory", desc: "100 SKUs with Stock In/Out, Transfers, Adjustments, and low-stock alerts." },
    ],
  },
  {
    category: "Commercial & Finance",
    items: [
      { name: "Customers (CRM)", href: "/erp/customers", desc: "100 enterprise clients, GSTIN profiles, credit limits, and revenue." },
      { name: "Vendors & Procurement", href: "/erp/procurement", desc: "Requisitions, supplier selection, Purchase Orders, and goods receipt." },
      { name: "Finance & Accounting", href: "/erp/finance", desc: "P&L, AR/AP, GST summary, and balanced double-entry ledger." },
      { name: "Invoicing & Expenses", href: "/erp/invoicing", desc: "GST-compliant invoices, PDF/Print, and operational expenses." },
    ],
  },
  {
    category: "Enterprise Governance",
    items: [
      { name: "Human Resources", href: "/erp/hr", desc: "Employee directory, attendance, leave approvals, and payroll overview." },
      { name: "Reports & Analytics", href: "/erp/reports", desc: "12 derived operational & financial reports with CSV/Print export." },
      { name: "Document Management", href: "/erp/documents", desc: "Centralized repository for licences, insurance, LR, and GST docs." },
      { name: "Audit Logs & Settings", href: "/erp/settings", desc: "Role-based permission simulation, branches, GST config, and audit trail." },
    ],
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#172B4D] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/dmart-logo.png"
              alt="DMart"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/erp"
              className="h-8 px-3.5 inline-flex items-center justify-center rounded-md bg-[#141518] text-white text-xs font-medium hover:bg-[#23252A] transition-colors"
            >
              Enter ERP Dashboard
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#E5E7EB] bg-[#F7F8FA]">
        <div className="max-w-6xl mx-auto px-6 py-14">
          <div className="max-w-3xl">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB] mb-2">
              Enterprise Supply Chain Platform
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#172B4D] tracking-tight leading-tight">
              LogiFlow Enterprise ERP
            </h1>
            <p className="mt-2 text-lg text-[#4B5563]">
              Integrated Logistics &amp; Supply Chain Management
            </p>
            <p className="mt-4 text-sm text-[#6B7280] leading-relaxed max-w-2xl">
              A unified operational platform built for freight forwarders, transport operators,
              warehouse networks, and enterprise supply chain teams. Pre-loaded with 500 interconnected
              shipments, 50 vehicles, 60 drivers, 10 warehouses, 100 SKUs, and GST-compliant financials
              persisted locally in your browser.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/erp"
                className="h-9 px-5 inline-flex items-center justify-center rounded-md bg-[#2563EB] text-white text-[13px] font-medium hover:bg-[#1D4ED8] transition-colors"
              >
                Enter ERP Dashboard
              </Link>
              <a
                href="#modules"
                className="h-9 px-5 inline-flex items-center justify-center rounded-md bg-white border border-[#E5E7EB] text-[#172B4D] text-[13px] font-medium hover:bg-[#F7F8FA] transition-colors"
              >
                Explore Modules
              </a>
            </div>
          </div>

          {/* Dataset Summary Strip */}
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Shipments", value: "500+" },
              { label: "Customers", value: "100" },
              { label: "Fleet & Drivers", value: "50 / 60" },
              { label: "Warehouses & SKUs", value: "10 / 100" },
              { label: "Invoices & Expenses", value: "100 / 200" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white border border-[#E5E7EB] rounded-md px-4 py-3"
              >
                <div className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                  {stat.label}
                </div>
                <div className="text-lg font-semibold text-[#172B4D] tabular-nums mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modules Directory */}
      <section id="modules" className="max-w-6xl mx-auto px-6 py-12 flex-1 w-full">
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-[#172B4D]">
            Explore ERP Modules
          </h2>
          <p className="text-xs text-[#6B7280] mt-1">
            All 22 functional modules operate on a single synchronized data model with LocalStorage persistence.
          </p>
        </div>

        <div className="space-y-8">
          {MODULE_GROUPS.map((group) => (
            <div key={group.category}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
                {group.category}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.items.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="block p-4 bg-white border border-[#E5E7EB] rounded-md hover:border-[#2563EB] transition-colors"
                  >
                    <div className="text-[13px] font-semibold text-[#172B4D]">
                      {item.name}
                    </div>
                    <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-[#F7F8FA] py-4 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>LogiFlow Logistics Pvt. Ltd. — Enterprise Logistics &amp; Supply Chain ERP</span>
          <span>Integrated Supply Chain, Fleet &amp; Warehouse Platform</span>
        </div>
      </footer>
    </div>
  );
}
