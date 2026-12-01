"use client";

import React from "react";
import {
  FoodItem,
  VendorProfile,
  getItemId,
  getPackagingFee,
  resolveItemImage,
} from "@/types/food";

interface ComboSliderProps {
  combos: FoodItem[];
  activeVendor: VendorProfile;
  getQuantity: (itemId: string) => number;
  onAdd: (item: FoodItem) => void;
  onRemove: (itemId: string) => void;
}

export function ComboSlider({
  combos,
  activeVendor,
  getQuantity,
  onAdd,
  onRemove,
}: ComboSliderProps) {
  if (combos.length === 0) return null;

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-slate-900">
          🔥 Curated Combos & Fast Buys
        </h2>
        <span className="text-[11px] text-slate-500">Upfront meal pricing</span>
      </div>

      <div className="flex overflow-x-auto gap-3 pb-1 no-scrollbar">
        {combos.map((combo) => {
          const itemId = getItemId(combo);
          const qty = getQuantity(itemId);
          const packFee = getPackagingFee(combo);
          const imgSrc = resolveItemImage(combo);

          return (
            <div
              key={itemId}
              className="w-64 shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-28 w-full bg-slate-100 relative">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={combo.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                      Combo Meal
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-bold text-sm text-slate-900 line-clamp-1">
                    {combo.name}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    {combo.description}
                  </p>
                  {packFee > 0 && (
                    <p className="text-[10px] text-amber-800 font-semibold mt-1">
                      +₦{packFee.toLocaleString()} packaging
                    </p>
                  )}
                </div>
              </div>

              <div className="px-3 pb-3 flex items-center justify-between">
                <span
                  className={`font-extrabold text-sm ${activeVendor.accentText}`}
                >
                  ₦{combo.price?.toLocaleString()}
                </span>

                {qty === 0 ? (
                  <button
                    type="button"
                    onClick={() => onAdd(combo)}
                    className={`${activeVendor.accentBg} hover:opacity-95 text-white px-3 py-1 rounded-xl text-xs font-bold`}
                  >
                    + Add Combo
                  </button>
                ) : (
                  <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => onRemove(itemId)}
                      className="w-6 h-6 bg-white rounded-lg font-bold text-xs"
                    >
                      -
                    </button>
                    <span className="text-xs font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => onAdd(combo)}
                      className={`${activeVendor.accentBg} w-6 h-6 text-white rounded-lg font-bold text-xs`}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}