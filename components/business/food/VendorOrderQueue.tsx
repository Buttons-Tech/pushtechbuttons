"use client";

import React, { useEffect, useState, useCallback } from "react";
import { RefreshCw, CheckCircle2, Bike, Utensils } from "lucide-react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");

export interface VendorOrder {
  _id: string;
  reference?: string;
  requesterName: string;
  requesterPhone: string;
  orderType?: "delivery" | "pickup";
  deliveryLocation: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
    packagingFee?: number;
  }[];
  foodSubtotal?: number;
  packagingTotal?: number;
  deliveryFee?: number;
  totalAmount: number;
  notes?: string;
  status: string;
  createdAt?: string;
}

interface VendorOrderQueueProps {
  vendorId: string;
  vendorName: string;
}

const NEXT_STATUS_MAP: Record<string, { next: string; label: string }> = {
  PENDING_PAYMENT: { next: "PAID", label: "Confirm Payment" },
  PAID: { next: "ACCEPTED_BY_VENDOR", label: "Start Cooking" },
  ACCEPTED_BY_VENDOR: { next: "OUT_FOR_DELIVERY", label: "Dispatch Rider" },
  OUT_FOR_DELIVERY: { next: "DELIVERED", label: "Mark Delivered" },
};

export function VendorOrderQueue({
  vendorId,
  vendorName,
}: VendorOrderQueueProps) {
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/orders/vendor/${encodeURIComponent(vendorId)}`,
      );
      if (!res.ok) return;
      const data: VendorOrder[] = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      // Ignore transient fetch errors
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 12000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  const handleAdvanceStatus = async (orderId: string, nextStatus: string) => {
    try {
      setUpdatingId(orderId);
      const res = await fetch(
        `${API_BASE}/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      if (!res.ok) return;
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, status: nextStatus } : o)),
      );
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
        <div>
          <h3 className="text-xs font-black text-white">
            Incoming Orders • {vendorName}
          </h3>
          <p className="text-[10px] text-gray-400">
            Updates sync live to customer order tracker
          </p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="bg-zinc-900 border border-zinc-800 text-amber-400 px-2.5 py-1 rounded-xl text-[10px] font-black flex items-center gap-1"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          Sync
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <p className="text-xs text-gray-500 py-4 text-center">
          Loading orders...
        </p>
      ) : orders.length === 0 ? (
        <p className="text-xs text-gray-500 py-4 text-center">
          No orders yet for {vendorName}.
        </p>
      ) : (
        <div className="space-y-2.5">
          {orders.map((ord) => {
            const action = NEXT_STATUS_MAP[ord.status];
            const isDone = ord.status === "DELIVERED";

            return (
              <div
                key={ord._id}
                className="p-3 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-white">
                      {ord.requesterName} •{" "}
                      <span className="text-amber-400 font-mono">
                        {ord.requesterPhone}
                      </span>
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {ord.orderType === "pickup"
                        ? "Pickup at Shop"
                        : ord.deliveryLocation}
                    </p>
                  </div>

                  <span
                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${
                      isDone
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {ord.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="text-[11px] text-gray-300 space-y-0.5 border-t border-zinc-800/80 pt-1.5">
                  {ord.items.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.name}
                        {item.packagingFee ? ` (+₦${item.packagingFee} pack)` : ""}
                      </span>
                      <span className="font-semibold text-white">
                        ₦{(item.unitPrice * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                {ord.notes && (
                  <p className="text-[10px] text-amber-300/90 bg-black/40 px-2.5 py-1 rounded-lg">
                    Note: {ord.notes}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800/80">
                  <span className="text-xs font-black text-emerald-400">
                    Total: ₦{ord.totalAmount.toLocaleString()}
                  </span>

                  {action ? (
                    <button
                      type="button"
                      disabled={updatingId === ord._id}
                      onClick={() => handleAdvanceStatus(ord._id, action.next)}
                      className="bg-amber-400 hover:bg-amber-300 text-black px-3 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 disabled:opacity-50"
                    >
                      {action.next === "ACCEPTED_BY_VENDOR" && (
                        <Utensils className="w-3 h-3" />
                      )}
                      {action.next === "OUT_FOR_DELIVERY" && (
                        <Bike className="w-3 h-3" />
                      )}
                      {action.next === "DELIVERED" && (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {updatingId === ord._id ? "Updating..." : action.label}
                    </button>
                  ) : (
                    <span className="text-[10px] text-emerald-400 font-bold">
                      Completed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}