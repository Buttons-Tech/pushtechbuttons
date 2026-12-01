"use client";

import React from "react";
import {
  FoodItem,
  VendorProfile,
  getItemId,
  getPackagingFee,
  resolveItemImage,
} from "@/types/food";

interface IndividualMenuGridProps {
  title: string;
  items: FoodItem[];
  activeVendor: VendorProfile;
  getQuantity: (itemId: string) => number;
  onAdd: (item: FoodItem) => void;
  onRemove: (itemId: string) => void;
}

const FALLBACK_FOOD_IMG =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80";

export function IndividualMenuGrid({
  title,
  items,
  activeVendor,
  getQuantity,
  onAdd,
  onRemove,
}: IndividualMenuGridProps) {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-slate-800">{title}</h2>
        <span className="text-xs text-slate-500">{items.length} items</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((food) => {
          const itemId = getItemId(food);
          const qty = getQuantity(itemId);
          const packFee = getPackagingFee(food);
          const imgSrc = resolveItemImage(food);

          return (
            <div
              key={itemId}
              className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden flex flex-row h-32 hover:shadow-md transition-shadow"
            >
              <div className="relative w-32 h-32 shrink-0 bg-slate-100">
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={food.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.onerror = null;
                      target.src = FALLBACK_FOOD_IMG;
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                    No Image
                  </div>
                )}
              </div>

              <div className="p-3 flex flex-col justify-between flex-1 min-w-0">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 truncate">
                    {food.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    {food.description}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-2 gap-2">
                  <div>
                    <span
                      className={`font-extrabold text-sm ${activeVendor.accentText}`}
                    >
                      ₦{food.price?.toLocaleString()}
                    </span>
                    {packFee > 0 && (
                      <span className="block text-[10px] text-slate-400">
                        +₦{packFee.toLocaleString()} pack
                      </span>
                    )}
                  </div>

                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAdd(food)}
                      className={`${activeVendor.accentBg} hover:opacity-95 text-white px-3 py-1 rounded-xl text-xs font-semibold shadow-xs transition-transform active:scale-95 shrink-0`}
                    >
                      + Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRemove(itemId)}
                        className="w-6 h-6 bg-white rounded-lg flex items-center justify-center font-bold text-slate-700 text-xs"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold text-slate-800">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdd(food)}
                        className={`${activeVendor.accentBg} w-6 h-6 rounded-lg flex items-center justify-center font-bold text-white text-xs`}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}