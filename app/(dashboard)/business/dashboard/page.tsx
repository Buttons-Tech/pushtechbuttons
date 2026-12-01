"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Store, User, Eye, Sparkles } from "lucide-react";
import { FOOD_VENDORS } from "@/data/foodVendors";
import { VendorOrderQueue } from "@/components/business/food/VendorOrderQueue";
import { VendorMenuManager } from "@/components/business/food/VendorMenuManager";

export default function BusinessDashboardPage() {
  const [selectedVendorSlug, setSelectedVendorSlug] = useState<string>(
    FOOD_VENDORS.find((v) => v.slug === "ultra-foods")?.slug ||
      FOOD_VENDORS[0].slug,
  );

  const activeVendor =
    FOOD_VENDORS.find((v) => v.slug === selectedVendorSlug) || FOOD_VENDORS[0];

  return (
    <div className="min-h-screen bg-black text-white p-4 max-w-md mx-auto space-y-4 pb-12">
      {/* Top Navigation Switcher */}
      <div className="flex items-center justify-between bg-zinc-950 p-2 rounded-2xl border border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-amber-400 text-black flex items-center justify-center font-black text-xs">
            <Store className="w-4 h-4" />
          </div>
          <span className="text-xs font-black text-white">Business Hub</span>
        </div>

        <Link
          href="/user/profile"
          className="flex items-center gap-1.5 text-[10px] font-bold text-gray-300 bg-zinc-900 px-2.5 py-1.5 rounded-xl border border-zinc-800 hover:border-amber-400 transition-all"
        >
          <User className="w-3 h-3 text-emerald-400" />
          <span>User Profile</span>
        </Link>
      </div>

      {/* Active Vendor Selector for V1 Testing */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {FOOD_VENDORS.map((vendor) => {
          const active = vendor.slug === activeVendor.slug;
          return (
            <button
              key={vendor.id}
              type="button"
              onClick={() => setSelectedVendorSlug(vendor.slug)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                active
                  ? "bg-amber-400 text-black"
                  : "bg-zinc-900 text-gray-300 border border-zinc-800"
              }`}
            >
              {vendor.name}
            </button>
          );
        })}
      </div>

      {/* Interactive Store Link */}
      <div className="bg-gradient-to-br from-amber-500/20 via-zinc-950 to-zinc-950 border border-amber-500/30 rounded-3xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Live Storefront
          </span>
          <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full">
            Online
          </span>
        </div>
        <h2 className="text-sm font-black text-white">{activeVendor.name}</h2>
        <p className="text-[10px] text-gray-400">
          Lobby link:{" "}
          <strong className="text-amber-300">
            /food?vendor={activeVendor.slug}
          </strong>
        </p>

        <Link
          href={`/food?vendor=${activeVendor.slug}`}
          className="flex items-center justify-between w-full bg-amber-400 text-black px-3 py-2 rounded-xl text-xs font-black hover:bg-amber-300 transition-all"
        >
          <span>Open Storefront in Food Lobby</span>
          <Eye className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Incoming Orders Queue */}
      <VendorOrderQueue
        vendorId={activeVendor.id}
        vendorName={activeVendor.name}
      />

      {/* Menu, Packaging & Stock Controls */}
      <VendorMenuManager
        vendorSlug={activeVendor.slug}
        vendorName={activeVendor.name}
      />
    </div>
  );
}