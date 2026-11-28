"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CategorySwitcher } from "@/components/vendors/CategorySwitcher";
import { ShareBillButton } from "@/components/vendors/ShareBillButton";
import { QuickAuthModal } from "@/components/auth/QuickAuthModal";

// --- Type Definitions ---
export interface FoodItem {
  _id?: string;
  id?: string;
  vendorId?: string;
  name: string;
  category: string;
  price: number;
  packagingFee?: number;
  isCombo?: boolean;
  description: string;
  image: string;
}

export interface TrayItem {
  item: FoodItem;
  quantity: number;
}

interface VendorProfile {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  prepTime: string;
  deliveryFee: number;
  isOpen: boolean;
  accentBg: string;
  accentText: string;
  accentBadge: string;
  bannerImage: string;
  whatsappNumber: string;
}

interface SavedOrderSnapshot {
  ref: string;
  vendorId: string;
  vendorName: string;
  items: TrayItem[];
  total: number;
  createdAt: string;
}

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");
const DEFAULT_WHATSAPP_NUMBER = "2349033811883";
const MONIEPOINT_ACCOUNT = "2043436716";
const MONIEPOINT_BANK = "First Bank PLC";
const RECENT_ORDERS_KEY = "buttns_recent_food_orders_v1";

const VENDORS: VendorProfile[] = [
  {
    id: "global-taste",
    slug: "global-taste",
    name: "Global Taste Restaurant",
    tagline: "Homestyle swallows, rice dishes & grilled proteins",
    prepTime: "20–25 mins",
    deliveryFee: 500,
    isOpen: true,
    accentBg: "bg-emerald-700",
    accentText: "text-emerald-700",
    accentBadge: "bg-amber-400 text-emerald-950",
    bannerImage: "/food/global_taste.jpeg",
    whatsappNumber: "2349033811883",
  },
  {
    id: "ultra-foods",
    slug: "ultra-foods",
    name: "Ultra Foods",
    tagline: "Fast meal combos, smoky jollof & daily specials",
    prepTime: "15–20 mins",
    deliveryFee: 500,
    isOpen: true,
    accentBg: "bg-orange-700",
    accentText: "text-orange-700",
    accentBadge: "bg-yellow-300 text-orange-950",
    bannerImage:
      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
    whatsappNumber: "2349033811883",
  },
  {
    id: "hireh-pearl",
    slug: "hireh-pearl",
    name: "Hireh-pearl Catering",
    tagline: "Party trays, curated combos & fresh kitchen bakes",
    prepTime: "25–30 mins",
    deliveryFee: 500,
    isOpen: true,
    accentBg: "bg-teal-800",
    accentText: "text-teal-800",
    accentBadge: "bg-amber-300 text-teal-950",
    bannerImage:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
    whatsappNumber: "2349033811883",
  },
];

const CATEGORIES = [
  "All",
  "Swallow",
  "Rice & Spaghetti",
  "Proteins",
  "Sides",
  "Drinks",
  "Snacks",
] as const;

function getPackagingFee(item: FoodItem): number {
  const raw = item.packagingFee ?? (item as { packFee?: number }).packFee ?? 0;
  return typeof raw === "number" && raw > 0 ? raw : 0;
}

function isComboItem(item: FoodItem): boolean {
  if (typeof item.isCombo === "boolean") return item.isCombo;
  return /combo|tray|pack|special|bundle/i.test(`${item.name} ${item.category}`);
}

function FoodMenuContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialCategory = searchParams.get("category") || "All";
  const initialVendorSlug = searchParams.get("vendor") || VENDORS[0].slug;

  // --- State ---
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
  const [isTrayOpen, setIsTrayOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // --- Checkout Form State ---
  const [orderType, setOrderType] = useState<"delivery" | "pickup">("delivery");
  const [deliveryAddress, setDeliveryAddress] = useState<string>("");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [receiptImage, setReceiptImage] = useState<File | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const activeVendor = useMemo(() => {
    return (
      VENDORS.find((v) => v.slug === selectedVendorSlug) ||
      VENDORS.find((v) => v.isOpen) ||
      VENDORS[0]
    );
  }, [selectedVendorSlug]);

  const activeCartVendor = useMemo(() => {
    if (!cartVendorId) return activeVendor;
    return VENDORS.find((v) => v.id === cartVendorId) || activeVendor;
  }, [cartVendorId, activeVendor]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_ORDERS_KEY);
      if (raw) {
        const parsed: SavedOrderSnapshot[] = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentOrders(parsed.slice(0, 3));
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    fetchMenuItems(activeVendor.slug);
  }, [activeVendor.slug]);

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

  const handleSelectVendor = (slug: string) => {
    setSelectedVendorSlug(slug);
    setSelectedCategory("All");
    const params = new URLSearchParams(searchParams.toString());
    params.set("vendor", slug);
    router.replace(`/food?${params.toString()}`, { scroll: false });
  };

  const getItemId = (item: FoodItem): string =>
    item._id || item.id || item.name;

  const comboItems = useMemo(() => {
    return menuItems.filter((item) => isComboItem(item));
  }, [menuItems]);

  const filteredIndividualItems = useMemo(() => {
    const base = menuItems.filter((item) => !isComboItem(item));
    if (selectedCategory === "All") return base;
    return base.filter(
      (item) => item.category?.toLowerCase() === selectedCategory.toLowerCase(),
    );
  }, [selectedCategory, menuItems]);

  const totalItemsCount = useMemo(() => {
    return tray.reduce((acc, curr) => acc + curr.quantity, 0);
  }, [tray]);

  const subtotalPrice = useMemo(() => {
    return tray.reduce((acc, curr) => acc + curr.item.price * curr.quantity, 0);
  }, [tray]);

  const packagingTotalPrice = useMemo(() => {
    return tray.reduce(
      (acc, curr) => acc + getPackagingFee(curr.item) * curr.quantity,
      0,
    );
  }, [tray]);

  const dispatchFee =
    orderType === "delivery" ? activeCartVendor.deliveryFee : 0;

  const finalTotalPrice = useMemo(() => {
    return subtotalPrice + packagingTotalPrice + dispatchFee;
  }, [subtotalPrice, packagingTotalPrice, dispatchFee]);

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

  const getItemQuantity = (itemId: string): number => {
    return tray.find((t) => getItemId(t.item) === itemId)?.quantity || 0;
  };

  const handleOneTapReorder = (order: SavedOrderSnapshot): void => {
    const targetVendor =
      VENDORS.find((v) => v.id === order.vendorId) || VENDORS[0];
    setSelectedVendorSlug(targetVendor.slug);
    setCartVendorId(targetVendor.id);
    setTray(order.items);
    setIsTrayOpen(true);
  };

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

    if (!customerName || !customerPhone) {
      alert("Please fill in your Name and Phone Number.");
      return;
    }

    if (orderType === "delivery" && !deliveryAddress) {
      alert("Please enter your delivery address.");
      return;
    }

    if (!receiptImage) {
      alert("Please upload your payment receipt screenshot before submitting.");
      return;
    }

    setIsProcessing(true);

    try {
      const orderItemsText = tray
        .map((t) => {
          const lineFood = t.item.price * t.quantity;
          const linePack = getPackagingFee(t.item) * t.quantity;
          const packNote = linePack > 0 ? ` (+₦${linePack.toLocaleString()} pack)` : "";
          return `• ${t.quantity}x ${t.item.name} - ₦${lineFood.toLocaleString()}${packNote}`;
        })
        .join("\n");

      const orderRef = `REF-${Date.now().toString().slice(-6)}`;

      const snapshot: SavedOrderSnapshot = {
        ref: orderRef,
        vendorId: activeCartVendor.id,
        vendorName: activeCartVendor.name,
        items: tray,
        total: finalTotalPrice,
        createdAt: new Date().toISOString(),
      };
      try {
        const updated = [snapshot, ...recentOrders].slice(0, 3);
        setRecentOrders(updated);
        localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write errors
      }

      const message =
        `🛍️ *NEW FOOD ORDER (${orderType.toUpperCase()})* 🛍️\n\n` +
        `🏪 *Kitchen:* ${activeCartVendor.name}\n` +
        `🔖 *Order Ref:* ${orderRef}\n` +
        `👤 *Customer Name:* ${customerName}\n` +
        `📞 *Phone:* ${customerPhone}\n` +
        (orderType === "delivery"
          ? `📍 *Delivery Address:* ${deliveryAddress}\n`
          : `🛵 *Order Type:* Pickup at Restaurant\n`) +
        `\n📋 *ORDER ITEMS:*\n${orderItemsText}\n\n` +
        `💵 *Food Subtotal:* ₦${subtotalPrice.toLocaleString()}\n` +
        (packagingTotalPrice > 0
          ? `🥡 *Packaging / Pack:* ₦${packagingTotalPrice.toLocaleString()}\n`
          : "") +
        (orderType === "delivery"
          ? `🚚 *Dispatch Fee:* ₦${dispatchFee.toLocaleString()}\n`
          : "") +
        `💰 *TOTAL PAID:* ₦${finalTotalPrice.toLocaleString()}\n` +
        `🏦 *Payment Method:* Bank Transfer (PAATEE by First Bank Ltd)\n` +
        (notes ? `📝 *Notes:* ${notes}\n` : "") +
        `\n📌 *Note:* Payment receipt attached/uploaded.`;

      const targetWhatsapp =
        activeCartVendor.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;

      window.open(
        `https://wa.me/${targetWhatsapp}?text=${encodeURIComponent(message)}`,
        "_blank",
      );
    } catch (err) {
      console.error(err);
      alert("Something went wrong. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-28 font-sans">
      {/* Lobby & Branded Storefront Header */}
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
            onClick={() => fetchMenuItems(activeVendor.slug)}
            className="text-[10px] bg-black/20 hover:bg-black/30 text-white px-2.5 py-1 rounded-full font-medium shrink-0"
          >
            🔄 Refresh
          </button>
        </div>

        <CategorySwitcher activeSlug="food" />

        {/* In-Lobby Vendor Switcher Bar */}
        <div className="flex overflow-x-auto gap-2 px-4 py-2 bg-black/20 no-scrollbar">
          {VENDORS.map((vendor) => {
            const isSelected = vendor.id === activeVendor.id;
            const hasCartItems = cartVendorId === vendor.id && totalItemsCount > 0;
            return (
              <button
                key={vendor.id}
                type="button"
                onClick={() => handleSelectVendor(vendor.slug)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-white text-slate-900 shadow-sm"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                <span>{vendor.name}</span>
                <span className="text-[10px] opacity-80">• {vendor.prepTime}</span>
                {hasCartItems && (
                  <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.2 rounded-full">
                    {totalItemsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Individual Menu Categories Bar */}
        <div className="flex overflow-x-auto gap-2 px-4 py-2 bg-black/10 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "bg-black/15 text-white hover:bg-black/25"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      {/* Main Food Lobby & Storefront Canvas */}
      <main className="max-w-3xl mx-auto px-4 py-4 space-y-6">
        {/* 1-Tap Reorder Strip */}
        {recentOrders.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                ⚡ 1-Tap Reorder
              </h2>
              <span className="text-[10px] text-slate-400">Recent meals</span>
            </div>
            <div className="flex overflow-x-auto gap-2.5 no-scrollbar">
              {recentOrders.map((ord) => (
                <button
                  key={ord.ref}
                  type="button"
                  onClick={() => handleOneTapReorder(ord)}
                  className="shrink-0 text-left bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl px-3 py-2 transition-colors"
                >
                  <p className="text-xs font-bold text-slate-900">
                    {ord.vendorName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {ord.items.reduce((s, i) => s + i.quantity, 0)} items •{" "}
                    <span className="font-bold text-emerald-700">
                      ₦{ord.total.toLocaleString()}
                    </span>
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent" />
            <p className="text-xs text-slate-500 mt-2">
              Loading {activeVendor.name} menu...
            </p>
          </div>
        )}

        {/* Error */}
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
            {/* Curated Combos Slider (Fast Buys Up Front) */}
            {comboItems.length > 0 && selectedCategory === "All" && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    🔥 Curated Combos & Fast Buys
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    Upfront meal pricing
                  </span>
                </div>

                <div className="flex overflow-x-auto gap-3 pb-1 no-scrollbar">
                  {comboItems.map((combo) => {
                    const itemId = getItemId(combo);
                    const qty = getItemQuantity(itemId);
                    const packFee = getPackagingFee(combo);
                    const rawImg =
                      combo.image ||
                      (combo as { imageUrl?: string }).imageUrl ||
                      "";

                    return (
                      <div
                        key={itemId}
                        className="w-64 shrink-0 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="h-28 w-full bg-slate-100 relative">
                            {rawImg ? (
                              <img
                                src={rawImg.replace("http://", "https://")}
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
                              onClick={() => addToTray(combo)}
                              className={`${activeVendor.accentBg} hover:opacity-95 text-white px-3 py-1 rounded-xl text-xs font-bold`}
                            >
                              + Add Combo
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200">
                              <button
                                type="button"
                                onClick={() => removeFromTray(itemId)}
                                className="w-6 h-6 bg-white rounded-lg font-bold text-xs"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => addToTray(combo)}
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
            )}

            {/* Individual Items Section */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-800">
                  {selectedCategory === "All"
                    ? "Individual Menu Items"
                    : selectedCategory}
                </h2>
                <span className="text-xs text-slate-500">
                  {filteredIndividualItems.length} items
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredIndividualItems.map((food) => {
                  const itemId = getItemId(food);
                  const qty = getItemQuantity(itemId);
                  const packFee = getPackagingFee(food);
                  const rawImg =
                    food.image ||
                    (food as { imageUrl?: string; img?: string }).imageUrl ||
                    (food as { img?: string }).img ||
                    "";

                  return (
                    <div
                      key={itemId}
                      className="bg-white rounded-2xl shadow-xs border border-slate-100 overflow-hidden flex flex-row h-32 hover:shadow-md transition-shadow"
                    >
                      <div className="relative w-32 h-32 shrink-0 bg-slate-100">
                        {rawImg ? (
                          <img
                            src={rawImg.replace("http://", "https://")}
                            alt={food.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.onerror = null;
                              target.src =
                                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80";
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
                              onClick={() => addToTray(food)}
                              className={`${activeVendor.accentBg} hover:opacity-95 text-white px-3 py-1 rounded-xl text-xs font-semibold shadow-xs transition-transform active:scale-95 shrink-0`}
                            >
                              + Add
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-1 border border-slate-200 shrink-0">
                              <button
                                type="button"
                                onClick={() => removeFromTray(itemId)}
                                className="w-6 h-6 bg-white rounded-lg flex items-center justify-center font-bold text-slate-700 text-xs"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold text-slate-800">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => addToTray(food)}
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
          </>
        )}
      </main>

      {/* Single-Vendor Cart Switch Guard Modal */}
      {pendingSwitchItem && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full rounded-2xl p-5 space-y-4 shadow-xl">
            <h3 className="font-extrabold text-base text-slate-900">
              Start a new tray with {activeVendor.name}?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Your current tray has items from{" "}
              <strong>{activeCartVendor.name}</strong>. Switching kitchens
              replaces your active tray so each order stays single-vendor.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setPendingSwitchItem(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700"
              >
                Keep {activeCartVendor.name}
              </button>
              <button
                type="button"
                onClick={confirmVendorCartSwitch}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold text-white ${activeVendor.accentBg}`}
              >
                Switch & Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Tray Bar */}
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

      {/* Checkout Drawer */}
      {isTrayOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end flex-col sm:justify-center items-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden">
            <div
              className={`p-4 ${activeCartVendor.accentBg} text-white flex items-center justify-between`}
            >
              <div>
                <h3 className="font-bold text-base">Complete Your Order</h3>
                <p className="text-xs text-white/85">
                  {activeCartVendor.name} • Pay via transfer & upload receipt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTrayOpen(false)}
                className="w-8 h-8 rounded-full bg-black/25 text-white flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {/* Order Summary */}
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

              {/* Delivery vs Pickup Toggle */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Fulfillment Type
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setOrderType("delivery")}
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
                    onClick={() => setOrderType("pickup")}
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

              {/* Customer Info Form */}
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

                {/* Bank Transfer Details */}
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
                      <p className="text-[10px] text-slate-500">
                        Account Number
                      </p>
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

                {/* Receipt Upload */}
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

                {/* Price Breakdown */}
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
                  ? "Submitting Order..."
                  : `Send Order & Receipt (₦${finalTotalPrice.toLocaleString()})`}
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
                onRequireAuth={() => setIsAuthModalOpen(true)}
              />
            </div>
          </div>
        </div>
      )}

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