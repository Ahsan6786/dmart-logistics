"use client";

import React from "react";
import Link from "next/link";
import { useErpStore } from "@/store/useErpStore";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/utils";

export default function NotificationsPage() {
  const notifications = useErpStore((s) => s.notifications);
  const markNotificationRead = useErpStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useErpStore((s) => s.markAllNotificationsRead);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description="Operational alerts for delayed shipments, expiring compliance documents, and low stock."
        breadcrumbs={[{ label: "LogiFlow ERP", href: "/erp" }, { label: "Notifications" }]}
        actions={
          <Button variant="secondary" onClick={markAllNotificationsRead}>
            Mark All Read
          </Button>
        }
      />

      <Card>
        <CardBody className="p-0 divide-y divide-[#E5E7EB]">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read ? "bg-white" : "bg-[#EFF6FF]"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={n.severity === "danger" ? "danger" : n.severity === "warning" ? "warning" : "info"}>
                    {n.module}
                  </Badge>
                  <span className="text-xs font-semibold text-[#172B4D]">{n.title}</span>
                  {!n.read && (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-[#2563EB] text-white rounded">
                      Unread
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4B5563]">{n.message}</p>
                <div className="text-[11px] text-[#6B7280] tabular-nums">{formatDateTime(n.timestamp)}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link href={n.href}>
                  <Button variant="secondary" size="sm">Open Module</Button>
                </Link>
                {!n.read && (
                  <Button variant="ghost" size="sm" onClick={() => markNotificationRead(n.id)}>
                    Mark Read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
