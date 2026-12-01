"use client";

import React from "react";
import { VendorProfile } from "@/types/food";

interface VendorSwitchModalProps {
  isOpen: boolean;
  currentCartVendor: VendorProfile;
  targetVendor: VendorProfile;
  onCancel: () => void;
  onConfirm: () => void;
}

export function VendorSwitchModal({
  isOpen,
  currentCartVendor,
  targetVendor,
  onCancel,
  onConfirm,
}: VendorSwitchModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white max-w-sm w-full rounded-2xl p-5 space-y-4 shadow-xl">
        <h3 className="font-extrabold text-base text-slate-900">
          Start a new tray with {targetVendor.name}?
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Your current tray has items from{" "}
          <strong>{currentCartVendor.name}</strong>. Switching kitchens
          replaces your active tray so each order stays single-vendor.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700"
          >
            Keep {currentCartVendor.name}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold text-white ${targetVendor.accentBg}`}
          >
            Switch & Add
          </button>
        </div>
      </div>
    </div>
  );
}