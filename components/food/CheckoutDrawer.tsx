"use client";

import React, { useState } from "react";
import {
  TrayItem,
  VendorProfile,
  getItemId,
  getPackagingFee,
} from "@/types/food";
import { TrackedOrder } from "@/components/food/LiveOrderTracker";
import { ShareBillButton } from "@/components/vendors/ShareBillButton";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");
const MONIEPOINT_ACCOUNT = "2043436716";
const MONIEPOINT_BANK = "First Bank PLC";

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  tray: TrayItem[];
  activeCartVendor: VendorProfile;
  subtotalPrice: number;
  packagingTotalPrice: number;
  dispatchFee: number;
  finalTotalPrice: number;
  orderType: "delivery" | "pickup";
  onOrderTypeChange: (type: "delivery" | "pickup") => void;
  onOrderSuccess: (createdOrder: TrackedOrder) => void;
  onRequireAuth: () => void;
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  tray,
  activeCartVendor,
  subtotalPrice,
  packagingTotalPrice,
  dispatchFee,
  finalTotalPrice,
  orderType,
  onOrderTypeChange,
  onOrderSuccess,
  onRequireAuth,
}: CheckoutDrawerProps) {
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyAccount = () => {
    navigator.clipboard.writeText(MONIEPOINT_ACCOUNT);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setReceiptImage(e.target.files[0]);
    }
  };

  const handleCompleteOrder = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setSubmitError(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitError("Please fill in your Name and Phone Number.");
      return;
    }

    if (orderType === "delivery" && !deliveryAddress.trim()) {
      setSubmitError("Please enter your delivery address.");
      return;
    }

    if (!receiptImage) {
      setSubmitError("Please upload your payment receipt screenshot first.");
      return;
    }

    setIsProcessing(true);

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") ||
            localStorage.getItem("buttns_token")
          : null;

      const itemsPayload = tray.map((t) => ({
        name: t.item.name,
        quantity: t.quantity,
        unitPrice: t.item.price,
        packagingFee: getPackagingFee(t.item),
      }));

      const locationText =
        orderType === "delivery"
          ? deliveryAddress.trim()
          : `Pickup at ${activeCartVendor.name}`;

      const payload = {
        vendorId: activeCartVendor.id,
        vendorName: activeCartVendor.name,
        category: "food",
        orderType,
        requesterName: customerName.trim(),
        requesterPhone: customerPhone.trim(),
        deliveryLocation: locationText,
        items: itemsPayload,
        foodSubtotal: subtotalPrice,
        packagingTotal: packagingTotalPrice,
        deliveryFee: dispatchFee,
        totalAmount: finalTotalPrice,
        notes: notes.trim() || undefined,
        receiptUrl: `uploaded:${receiptImage.name}`,
        paymentMethod: "BANK_TRANSFER",
      };

      const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(
          errBody.message || `Order submission failed (${res.status})`,
        );
      }

      const saved = await res.json();
      const orderId = saved.id || saved._id;

      onOrderSuccess({
        id: orderId,
        _id: orderId,
        reference: saved.reference,
        vendorName: activeCartVendor.name,
        orderType,
        deliveryLocation: locationText,
        totalAmount: saved.totalAmount || finalTotalPrice,
        status: saved.status || "PAID",
        items: itemsPayload,
        createdAt: saved.createdAt || new Date().toISOString(),
      });
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not submit order. Please try again.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex justify-end flex-col sm:justify-center items-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden">
        <div
          className={`p-4 ${activeCartVendor.accentBg} text-white flex items-center justify-between`}
        >
          <div>
            <h3 className="font-bold text-base">Complete Your Order</h3>
            <p className="text-xs text-white/85">
              {activeCartVendor.name} • Instant in-app order & tracking
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/25 text-white flex items-center justify-center font-bold text-sm"
          >
            ✕
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {submitError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold p-3 rounded-xl">
              {submitError}
            </div>
          )}

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Order Items
            </p>
            {tray.map(({ item, quantity }) => (
              <div
                key={getItemId(item)}
                className="flex justify-between text-xs"
              >
                <span className="text-slate-800">
                  {quantity}x {item.name}
                </span>
                <span className="font-semibold text-slate-900">
                  ₦{(item.price * quantity).toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Fulfillment Type
            </label>
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => onOrderTypeChange("delivery")}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  orderType === "delivery"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                🛵 Delivery (+₦{activeCartVendor.deliveryFee})
              </button>
              <button
                type="button"
                onClick={() => onOrderTypeChange("pickup")}
                className={`py-2 rounded-xl text-xs font-bold transition-all ${
                  orderType === "pickup"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                🏪 Pickup at Shop
              </button>
            </div>
          </div>

          <form
            id="checkout-form"
            onSubmit={handleCompleteOrder}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chigozie"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="08012345678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            {orderType === "delivery" && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Delivery Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Street name, house number or landmark"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Special Notes
              </label>
              <input
                type="text"
                placeholder="e.g. Extra pepper, no onions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl space-y-2 mt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                  Bank Transfer Details
                </span>
                <span className="text-[10px] bg-amber-200 text-amber-900 font-extrabold px-2 py-0.5 rounded-full">
                  PAATEE by First Bank Ltd
                </span>
              </div>

              <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-200">
                <div>
                  <p className="text-[10px] text-slate-500">Account Number</p>
                  <p className="text-base font-black text-slate-900 font-mono tracking-wider">
                    {MONIEPOINT_ACCOUNT}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-transform active:scale-95"
                >
                  {copied ? "Copied! ✓" : "Copy"}
                </button>
              </div>

              <p className="text-[10px] text-amber-800">
                Bank Name: <strong>{MONIEPOINT_BANK}</strong>
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                Upload Payment Receipt (Screenshot) *
              </label>
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-3 text-center bg-slate-50 hover:bg-slate-100 transition-colors relative">
                <input
                  type="file"
                  accept="image/*"
                  required
                  onChange={handleReceiptUpload}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
                <div className="flex flex-col items-center justify-center gap-1">
                  <span className="text-lg">🧾</span>
                  <p className="text-xs text-slate-600 font-medium">
                    {receiptImage ? (
                      <span className="text-emerald-700 font-bold">
                        {receiptImage.name}
                      </span>
                    ) : (
                      "Tap to select or upload payment screenshot"
                    )}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    PNG, JPG, or JPEG up to 5MB
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-100 p-3 rounded-2xl space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Food Subtotal</span>
                <span>₦{subtotalPrice.toLocaleString()}</span>
              </div>
              {packagingTotalPrice > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Takeaway Packaging</span>
                  <span>₦{packagingTotalPrice.toLocaleString()}</span>
                </div>
              )}
              {orderType === "delivery" && (
                <div className="flex justify-between text-slate-600">
                  <span>Dispatch Fee</span>
                  <span>₦{dispatchFee.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-1.5 mt-1">
                <span>Total Amount to Pay</span>
                <span className="text-emerald-700">
                  ₦{finalTotalPrice.toLocaleString()}
                </span>
              </div>
            </div>
          </form>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2.5">
          <button
            type="submit"
            form="checkout-form"
            disabled={isProcessing}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl shadow-lg text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {isProcessing
              ? "Placing Order..."
              : `Place Order Now (₦${finalTotalPrice.toLocaleString()})`}
          </button>

          <ShareBillButton
            vendorId={activeCartVendor.id}
            vendorName={activeCartVendor.name}
            category="food"
            items={tray.map((t) => ({
              name: t.item.name,
              quantity: t.quantity,
              unitPrice: t.item.price + getPackagingFee(t.item),
            }))}
            totalAmount={finalTotalPrice}
            deliveryLocation={
              orderType === "delivery"
                ? deliveryAddress || "Mainland Lagos"
                : `Pickup at ${activeCartVendor.name}`
            }
            onRequireAuth={onRequireAuth}
          />
        </div>
      </div>
    </div>
  );
}