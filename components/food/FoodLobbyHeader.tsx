"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { VendorProfile } from "@/types/food";
import { FOOD_CATEGORIES } from "@/data/foodVendors";
import { CategorySwitcher } from "@/components/vendors/CategorySwitcher";

interface FoodLobbyHeaderProps {
  vendors: VendorProfile[];
  activeVendor: VendorProfile;
  cartVendorId: string | null;
  totalItemsCount: number;
  selectedCategory: string;
  onSelectVendor: (slug: string) => void;
  onSelectCategory: (category: string) => void;
  onRefresh: () => void;
}

export function FoodLobbyHeader({
  vendors,
  activeVendor,
  cartVendorId,
  totalItemsCount,
  selectedCategory,
  onSelectVendor,
  onSelectCategory,
  onRefresh,
}: FoodLobbyHeaderProps) {
  const router = useRouter();

  return (
    <header
      className={`sticky top-0 z-20 ${activeVendor.accentBg} text-white shadow-md transition-colors`}
    >
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="text-xs bg-black/20 hover:bg-black/30 px-2.5 py-1 rounded-lg font-semibold shrink-0"
          >
            ← Home
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                {activeVendor.name}
              </h1>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${activeVendor.accentBadge}`}
              >
                {activeVendor.prepTime}
              </span>
            </div>
            <p className="text-[11px] text-white/85 truncate">
              {activeVendor.tagline}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="text-[10px] bg-black/20 hover:bg-black/30 text-white px-2.5 py-1 rounded-full font-medium shrink-0"
        >
          🔄 Refresh
        </button>
      </div>

      <CategorySwitcher activeSlug="food" />

      <div className="flex overflow-x-auto gap-2 px-4 py-2 bg-black/20 no-scrollbar">
        {vendors.map((vendor) => {
          const isSelected = vendor.id === activeVendor.id;
          const hasCartItems =
            cartVendorId === vendor.id && totalItemsCount > 0;

          return (
            <button
              key={vendor.id}
              type="button"
              onClick={() => onSelectVendor(vendor.slug)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                isSelected
                  ? "bg-white text-slate-900 shadow-xs"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <span>{vendor.name}</span>
              <span className="text-[10px] opacity-80">• {vendor.prepTime}</span>
              {hasCartItems && (
                <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                  {totalItemsCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex overflow-x-auto gap-2 px-4 py-2 bg-black/10 no-scrollbar">
        {FOOD_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? "bg-amber-400 text-slate-950 shadow-xs"
                : "bg-black/15 text-white hover:bg-black/25"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </header>
  );
}