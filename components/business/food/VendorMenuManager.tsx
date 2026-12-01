"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Edit3, Plus, Check, X } from "lucide-react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://kitchen-server-d763.onrender.com"
).replace(/\/$/, "");

interface BackendFoodItem {
  _id: string;
  vendorSlug?: string;
  name: string;
  category: string;
  price: number;
  packagingFee?: number;
  isCombo?: boolean;
  isOutOfStock?: boolean;
  description?: string;
}

interface VendorMenuManagerProps {
  vendorSlug: string;
  vendorName: string;
}

export function VendorMenuManager({
  vendorSlug,
  vendorName,
}: VendorMenuManagerProps) {
  const [items, setItems] = useState<BackendFoodItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editPackFee, setEditPackFee] = useState<number>(0);

  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newCategory, setNewCategory] = useState<string>("Rice & Spaghetti");
  const [newPrice, setNewPrice] = useState<number>(2500);
  const [newPackFee, setNewPackFee] = useState<number>(200);
  const [newIsCombo, setNewIsCombo] = useState<boolean>(false);
  const [newDescription, setNewDescription] = useState<string>("");
  const [savingNew, setSavingNew] = useState<boolean>(false);

  const fetchVendorMenu = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/food?vendor=${encodeURIComponent(vendorSlug)}`,
      );
      if (!res.ok) return;
      const data: BackendFoodItem[] = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [vendorSlug]);

  useEffect(() => {
    fetchVendorMenu();
  }, [fetchVendorMenu]);

  const toggleStock = async (item: BackendFoodItem) => {
    const nextOutOfStock = !Boolean(item.isOutOfStock);
    setItems((prev) =>
      prev.map((i) =>
        i._id === item._id ? { ...i, isOutOfStock: nextOutOfStock } : i,
      ),
    );
    await fetch(`${API_BASE}/food/${encodeURIComponent(item._id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isOutOfStock: nextOutOfStock }),
    });
  };

  const handleSavePricing = async (id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i._id === id ? { ...i, price: editPrice, packagingFee: editPackFee } : i,
      ),
    );
    setEditingId(null);

    await fetch(`${API_BASE}/food/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ price: editPrice, packagingFee: editPackFee }),
    });
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    try {
      setSavingNew(true);
      const res = await fetch(`${API_BASE}/food`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorSlug,
          name: newName.trim(),
          category: newCategory,
          price: Number(newPrice) || 0,
          packagingFee: Number(newPackFee) || 0,
          isCombo: newIsCombo,
          description:
            newDescription.trim() || `${newName.trim()} prepared fresh by ${vendorName}.`,
        }),
      });
      if (res.ok) {
        const created: BackendFoodItem = await res.json();
        setItems((prev) => [created, ...prev]);
        setNewName("");
        setNewDescription("");
        setNewIsCombo(false);
        setShowAddForm(false);
      }
    } finally {
      setSavingNew(false);
    }
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
        <div>
          <h3 className="text-xs font-black text-white">
            Menu, Packaging & Stock
          </h3>
          <p className="text-[10px] text-gray-400">
            Changes update {vendorName} live
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="bg-zinc-900 border border-zinc-800 text-amber-400 px-2.5 py-1 rounded-xl text-[10px] font-black flex items-center gap-1"
        >
          {showAddForm ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          {showAddForm ? "Close" : "Add Item"}
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateItem}
          className="p-3 bg-zinc-900 rounded-2xl border border-amber-500/30 space-y-2.5 text-xs"
        >
          <input
            type="text"
            required
            placeholder="Dish or Combo name (e.g. Ultra Jollof Combo)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10px] text-gray-400 mb-0.5">
                Price (₦)
              </label>
              <input
                type="number"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(Number(e.target.value))}
                className="w-full bg-black border border-zinc-700 rounded-xl px-2 py-1 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-0.5">
                Pack Fee (₦)
              </label>
              <input
                type="number"
                value={newPackFee}
                onChange={(e) => setNewPackFee(Number(e.target.value))}
                className="w-full bg-black border border-zinc-700 rounded-xl px-2 py-1 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-gray-400 mb-0.5">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full bg-black border border-zinc-700 rounded-xl px-2 py-1 text-xs text-white"
              >
                <option value="Rice & Spaghetti">Rice & Spaghetti</option>
                <option value="Swallow">Swallow</option>
                <option value="Proteins">Proteins</option>
                <option value="Sides">Sides</option>
                <option value="Drinks">Drinks</option>
                <option value="Snacks">Snacks</option>
              </select>
            </div>
          </div>

          <input
            type="text"
            placeholder="Short description..."
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white"
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={newIsCombo}
                onChange={(e) => setNewIsCombo(e.target.checked)}
              />
              Feature in Curated Combos Slider
            </label>

            <button
              type="submit"
              disabled={savingNew}
              className="bg-amber-400 text-black font-black px-3 py-1.5 rounded-xl text-[11px]"
            >
              {savingNew ? "Saving..." : "Save Dish"}
            </button>
          </div>
        </form>
      )}

      {loading && items.length === 0 ? (
        <p className="text-xs text-gray-500 py-4 text-center">
          Loading menu items...
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const isSoldOut = Boolean(item.isOutOfStock);
            const pack = item.packagingFee || 0;

            return (
              <div
                key={item._id}
                className="p-3 bg-zinc-900 rounded-2xl border border-zinc-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white truncate block">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {item.category}
                      {item.isCombo ? " • Combo" : ""}
                      {pack > 0 ? ` • Pack: ₦${pack.toLocaleString()}` : ""}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleStock(item)}
                    className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full transition-all shrink-0 ${
                      !isSoldOut
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-red-500/20 text-red-400 border border-red-500/30"
                    }`}
                  >
                    {!isSoldOut ? "In Stock" : "Sold Out"}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-zinc-800/80">
                  {editingId === item._id ? (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-gray-400">₦</span>
                      <input
                        type="number"
                        value={editPrice}
                        onChange={(e) => setEditPrice(Number(e.target.value))}
                        className="w-20 bg-black border border-amber-400 rounded-lg px-2 py-0.5 text-xs text-white"
                      />
                      <span className="text-[10px] text-gray-400">Pack:</span>
                      <input
                        type="number"
                        value={editPackFee}
                        onChange={(e) => setEditPackFee(Number(e.target.value))}
                        className="w-16 bg-black border border-zinc-600 rounded-lg px-2 py-0.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleSavePricing(item._id)}
                        className="bg-amber-400 text-black p-1 rounded-lg"
                        aria-label="Save price"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-amber-400">
                        ₦{item.price?.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item._id);
                          setEditPrice(item.price || 0);
                          setEditPackFee(item.packagingFee || 0);
                        }}
                        className="text-gray-500 hover:text-amber-400"
                        aria-label="Edit price and packaging"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <span className="text-[10px] text-gray-500">Live Sync</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}