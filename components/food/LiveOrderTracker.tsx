"use client";

import React, { useEffect, useState } from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");

export interface TrackedOrder {
  _id?: string;
  id?: string;
  reference?: string;
  vendorName: string;
  orderType?: "delivery" | "pickup";
  deliveryLocation: string;
  totalAmount: number;
  status: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
    packagingFee?: number;
  }[];
  createdAt?: string;
}

interface LiveOrderTrackerProps {
  orderId: string;
  initialOrder?: TrackedOrder | null;
  onDismiss: () => void;
}

const STEPS = [
  { key: "PAID", label: "Order Sent & Paid" },
  { key: "ACCEPTED_BY_VENDOR", label: "Kitchen Cooking" },
  { key: "OUT_FOR_DELIVERY", label: "Rider En Route" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function getStepIndex(status: string): number {
  if (status === "PENDING_PAYMENT") return 0;
  const idx = STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}

export function LiveOrderTracker({
  orderId,
  initialOrder,
  onDismiss,
}: LiveOrderTrackerProps) {
  const [order, setOrder] = useState<TrackedOrder | null>(initialOrder || null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchOrderStatus = async () => {
    try {
      setIsRefreshing(true);
      const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}`);
      if (!res.ok) return;
      const data: TrackedOrder = await res.json();
      setOrder(data);
    } catch {
      // Silently retry on next interval
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrderStatus();
    const timer = setInterval(fetchOrderStatus, 10000);
    return () => clearInterval(timer);
  }, [orderId]);

  if (!order) return null;

  const isCancelled =
    order.status === "CANCELLED" || order.status === "EXPIRED";
  const currentStep = getStepIndex(order.status);

  return (
    <section className="bg-white border-2 border-emerald-500 rounded-2xl p-4 shadow-md space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <h2 className="text-sm font-extrabold text-slate-900">
              Live Order Tracking • {order.vendorName}
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Ref: <span className="font-mono font-bold">{order.reference || orderId.slice(-6)}</span> •{" "}
            {order.orderType === "pickup" ? "Pickup at Kitchen" : order.deliveryLocation}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={fetchOrderStatus}
            disabled={isRefreshing}
            className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-1 rounded-lg"
          >
            {isRefreshing ? "..." : "Refresh"}
          </button>
          {order.status === "DELIVERED" && (
            <button
              type="button"
              onClick={onDismiss}
              className="text-[10px] bg-emerald-600 text-white font-bold px-2.5 py-1 rounded-lg"
            >
              Done
            </button>
          )}
        </div>
      </div>

      {isCancelled ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700 font-semibold">
          This order was marked as {order.status}. Please contact support or place a fresh order.
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-1.5 pt-1">
          {STEPS.map((step, idx) => {
            const completed = idx <= currentStep;
            return (
              <div key={step.key} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    completed ? "bg-emerald-600" : "bg-slate-200"
                  }`}
                />
                <p
                  className={`text-[10px] leading-tight font-bold ${
                    completed ? "text-emerald-800" : "text-slate-400"
                  }`}
                >
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100">
        <span className="text-slate-600">
          {order.items?.reduce((sum, i) => sum + i.quantity, 0) || 0} items ordered
        </span>
        <span className="font-extrabold text-emerald-700">
          Total: ₦{order.totalAmount?.toLocaleString()}
        </span>
      </div>
    </section>
  );
}