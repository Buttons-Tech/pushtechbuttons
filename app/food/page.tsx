"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  FoodItem,
  TrayItem,
  SavedOrderSnapshot,
  getItemId,
  getPackagingFee,
  isComboItem,
} from "@/types/food";
import { FOOD_VENDORS } from "@/data/foodVendors";
import { FoodLobbyHeader } from "@/components/food/FoodLobbyHeader";
import { QuickReorderStrip } from "@/components/food/QuickReorderStrip";
import { ComboSlider } from "@/components/food/ComboSlider";
import { IndividualMenuGrid } from "@/components/food/IndividualMenuGrid";
import { VendorSwitchModal } from "@/components/food/VendorSwitchModal";
import { CheckoutDrawer } from "@/components/food/CheckoutDrawer";
import {
  LiveOrderTracker,
  TrackedOrder,
} from "@/components/food/LiveOrderTracker";
import { QuickAuthModal } from "@/components/auth/QuickAuthModal";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");
const RECENT_ORDERS_KEY = "buttns_recent_food_orders_v1";
const ACTIVE_ORDER_KEY = "buttns_active_food_order_id_v1";

function FoodMenuContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialCategory = searchParams.get("category") || "All";
  const initialVendorSlug = searchParams.get("vendor") || FOOD_VENDORS[0].slug;

  const [selectedVendorSlug, setSelectedVendorSlug] =
    useState<string>(initialVendorSlug);
  const [menuItems, setMenuItems] = useState<FoodItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [tray, setTray] = useState<TrayItem[]>([]);
  const [cartVendorId, setCartVendorId] = useState<string | null>(null);
  const [pendingSwitchItem, setPendingSwitchItem] = useState<{
    item: FoodItem;
    targetVendorId: string;
  } | null>(null);

  const [recentOrders, setRecentOrders] = useState<SavedOrderSnapshot[]>([]);
  const [activeTrackedOrder, setActiveTrackedOrder] =
    useState<TrackedOrder | null>(null);
  const [activeTrackedOrderId, setActiveTrackedOrderId] = useState<
    string | null
  >(null);

  const [orderType, setOrderType] = useState<"delivery" | "pickup">("delivery");
  const [isTrayOpen, setIsTrayOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const activeVendor = useMemo(() => {
    return (
      FOOD_VENDORS.find((v) => v.slug === selectedVendorSlug) ||
      FOOD_VENDORS.find((v) => v.isOpen) ||
      FOOD_VENDORS[0]
    );
  }, [selectedVendorSlug]);

  const activeCartVendor = useMemo(() => {
    if (!cartVendorId) return activeVendor;
    return FOOD_VENDORS.find((v) => v.id === cartVendorId) || activeVendor;
  }, [cartVendorId, activeVendor]);

  const pendingTargetVendor = useMemo(() => {
    if (!pendingSwitchItem) return activeVendor;
    return (
      FOOD_VENDORS.find((v) => v.id === pendingSwitchItem.targetVendorId) ||
      activeVendor
    );
  }, [pendingSwitchItem, activeVendor]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_ORDERS_KEY);
      if (raw) {
        const parsed: SavedOrderSnapshot[] = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentOrders(parsed.slice(0, 3));
      }
      const savedActiveId = localStorage.getItem(ACTIVE_ORDER_KEY);
      if (savedActiveId) setActiveTrackedOrderId(savedActiveId);
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const fetchMenuItems = async (vendorSlug: string): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);
      const endpoint = `${API_BASE}/food?vendor=${encodeURIComponent(vendorSlug)}`;
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error(`Server returned status: ${res.status}`);
      const data: FoodItem[] = await res.json();
      setMenuItems(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch food items",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenuItems(activeVendor.slug);
  }, [activeVendor.slug]);

  const handleSelectVendor = (slug: string) => {
    setSelectedVendorSlug(slug);
    setSelectedCategory("All");
    const params = new URLSearchParams(searchParams.toString());
    params.set("vendor", slug);
    router.replace(`/food?${params.toString()}`, { scroll: false });
  };

  const comboItems = useMemo(
    () => menuItems.filter((item) => isComboItem(item)),
    [menuItems],
  );

  const filteredIndividualItems = useMemo(() => {
    const base = menuItems.filter((item) => !isComboItem(item));
    if (selectedCategory === "All") return base;
    return base.filter(
      (item) => item.category?.toLowerCase() === selectedCategory.toLowerCase(),
    );
  }, [selectedCategory, menuItems]);

  const totalItemsCount = useMemo(
    () => tray.reduce((acc, curr) => acc + curr.quantity, 0),
    [tray],
  );

  const subtotalPrice = useMemo(
    () => tray.reduce((acc, curr) => acc + curr.item.price * curr.quantity, 0),
    [tray],
  );

  const packagingTotalPrice = useMemo(
    () =>
      tray.reduce(
        (acc, curr) => acc + getPackagingFee(curr.item) * curr.quantity,
        0,
      ),
    [tray],
  );

  const dispatchFee =
    orderType === "delivery" ? activeCartVendor.deliveryFee : 0;

  const finalTotalPrice = useMemo(
    () => subtotalPrice + packagingTotalPrice + dispatchFee,
    [subtotalPrice, packagingTotalPrice, dispatchFee],
  );

  const commitAddToTray = (item: FoodItem, vendorId: string): void => {
    const targetId = getItemId(item);
    setCartVendorId(vendorId);
    setTray((prev) => {
      const existing = prev.find((t) => getItemId(t.item) === targetId);
      if (existing) {
        return prev.map((t) =>
          getItemId(t.item) === targetId
            ? { ...t, quantity: t.quantity + 1 }
            : t,
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const addToTray = (item: FoodItem): void => {
    if (tray.length > 0 && cartVendorId && cartVendorId !== activeVendor.id) {
      setPendingSwitchItem({ item, targetVendorId: activeVendor.id });
      return;
    }
    commitAddToTray(item, activeVendor.id);
  };

  const confirmVendorCartSwitch = (): void => {
    if (!pendingSwitchItem) return;
    setTray([]);
    commitAddToTray(pendingSwitchItem.item, pendingSwitchItem.targetVendorId);
    setPendingSwitchItem(null);
  };

  const removeFromTray = (itemId: string): void => {
    setTray((prev) => {
      const next = prev
        .map((t) =>
          getItemId(t.item) === itemId ? { ...t, quantity: t.quantity - 1 } : t,
        )
        .filter((t) => t.quantity > 0);
      if (next.length === 0) setCartVendorId(null);
      return next;
    });
  };

  const getItemQuantity = (itemId: string): number =>
    tray.find((t) => getItemId(t.item) === itemId)?.quantity || 0;

  const handleOneTapReorder = (order: SavedOrderSnapshot): void => {
    const targetVendor =
      FOOD_VENDORS.find((v) => v.id === order.vendorId) || FOOD_VENDORS[0];
    setSelectedVendorSlug(targetVendor.slug);
    setCartVendorId(targetVendor.id);
    setTray(order.items);
    setIsTrayOpen(true);
  };

  const handleOrderSuccess = (createdOrder: TrackedOrder): void => {
    const orderId = createdOrder.id || createdOrder._id || "";
    const snapshot: SavedOrderSnapshot = {
      ref: createdOrder.reference || orderId.slice(-6),
      vendorId: activeCartVendor.id,
      vendorName: activeCartVendor.name,
      items: tray,
      total: createdOrder.totalAmount,
      createdAt: new Date().toISOString(),
    };

    try {
      const updated = [snapshot, ...recentOrders].slice(0, 3);
      setRecentOrders(updated);
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
      if (orderId) localStorage.setItem(ACTIVE_ORDER_KEY, orderId);
    } catch {
      // Ignore storage write errors
    }

    setActiveTrackedOrder(createdOrder);
    if (orderId) setActiveTrackedOrderId(orderId);
    setTray([]);
    setCartVendorId(null);
    setIsTrayOpen(false);
  };

  const handleDismissTracker = (): void => {
    setActiveTrackedOrder(null);
    setActiveTrackedOrderId(null);
    try {
      localStorage.removeItem(ACTIVE_ORDER_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28 font-sans">
      <FoodLobbyHeader
        vendors={FOOD_VENDORS}
        activeVendor={activeVendor}
        cartVendorId={cartVendorId}
        totalItemsCount={totalItemsCount}
        selectedCategory={selectedCategory}
        onSelectVendor={handleSelectVendor}
        onSelectCategory={setSelectedCategory}
        onRefresh={() => fetchMenuItems(activeVendor.slug)}
      />

      <main className="max-w-3xl mx-auto px-4 py-4 space-y-6">
        {activeTrackedOrderId && (
          <LiveOrderTracker
            orderId={activeTrackedOrderId}
            initialOrder={activeTrackedOrder}
            onDismiss={handleDismissTracker}
          />
        )}

        <QuickReorderStrip
          orders={recentOrders}
          onReorder={handleOneTapReorder}
        />

        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
            <p className="text-xs text-slate-500 mt-2">
              Loading {activeVendor.name} menu...
            </p>
          </div>
        )}

        {error && !isLoading && (
          <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl text-center my-4">
            <p className="text-xs text-rose-700 font-semibold">{error}</p>
            <button
              type="button"
              onClick={() => fetchMenuItems(activeVendor.slug)}
              className="mt-2 text-xs bg-rose-600 text-white px-3 py-1 rounded-lg font-bold"
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !error && (
          <>
            {selectedCategory === "All" && (
              <ComboSlider
                combos={comboItems}
                activeVendor={activeVendor}
                getQuantity={getItemQuantity}
                onAdd={addToTray}
                onRemove={removeFromTray}
              />
            )}

            <IndividualMenuGrid
              title={
                selectedCategory === "All"
                  ? "Individual Menu Items"
                  : selectedCategory
              }
              items={filteredIndividualItems}
              activeVendor={activeVendor}
              getQuantity={getItemQuantity}
              onAdd={addToTray}
              onRemove={removeFromTray}
            />
          </>
        )}
      </main>

      <VendorSwitchModal
        isOpen={Boolean(pendingSwitchItem)}
        currentCartVendor={activeCartVendor}
        targetVendor={pendingTargetVendor}
        onCancel={() => setPendingSwitchItem(null)}
        onConfirm={confirmVendorCartSwitch}
      />

      {totalItemsCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-3 z-30 shadow-2xl">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">
                {activeCartVendor.name} • {totalItemsCount} items
              </p>
              <p className="text-lg font-black text-emerald-700">
                ₦{finalTotalPrice.toLocaleString()}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsTrayOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-2xl shadow-lg text-sm transition-transform active:scale-95"
            >
              Checkout & Pay ➔
            </button>
          </div>
        </div>
      )}

      <CheckoutDrawer
        isOpen={isTrayOpen}
        onClose={() => setIsTrayOpen(false)}
        tray={tray}
        activeCartVendor={activeCartVendor}
        subtotalPrice={subtotalPrice}
        packagingTotalPrice={packagingTotalPrice}
        dispatchFee={dispatchFee}
        finalTotalPrice={finalTotalPrice}
        orderType={orderType}
        onOrderTypeChange={setOrderType}
        onOrderSuccess={handleOrderSuccess}
        onRequireAuth={() => setIsAuthModalOpen(true)}
      />

      <QuickAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

export default function FoodPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500">
          Loading page...
        </div>
      }
    >
      <FoodMenuContent />
    </Suspense>
  );
}