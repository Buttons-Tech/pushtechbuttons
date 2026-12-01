"use client";

import React from "react";
import { SavedOrderSnapshot } from "@/types/food";

interface QuickReorderStripProps {
  orders: SavedOrderSnapshot[];
  onReorder: (order: SavedOrderSnapshot) => void;
}

export function QuickReorderStrip({ orders, onReorder }: QuickReorderStripProps) {
  if (orders.length === 0) return null;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
          ⚡ 1-Tap Reorder
        </h2>
        <span className="text-[10px] text-slate-400">Recent meals</span>
      </div>
      <div className="flex overflow-x-auto gap-2.5 no-scrollbar">
        {orders.map((ord) => (
          <button
            key={ord.ref}
            type="button"
            onClick={() => onReorder(ord)}
            className="shrink-0 text-left bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl px-3 py-2 transition-colors"
          >
            <p className="text-xs font-bold text-slate-900">{ord.vendorName}</p>
            <p className="text-[11px] text-slate-500">
              {ord.items.reduce((sum, i) => sum + i.quantity, 0)} items •{" "}
              <span className="font-bold text-emerald-700">
                ₦{ord.total.toLocaleString()}
              </span>
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}