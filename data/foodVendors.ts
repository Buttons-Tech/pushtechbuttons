import { VendorProfile } from "@/types/food";

export const FOOD_VENDORS: VendorProfile[] = [
  {
    id: "global-taste",
    slug: "global-taste",
    name: "Global Taste Restaurant",
    tagline: "Homestyle swallows, rice dishes & grilled proteins",
    prepTime: "20-25 mins",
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
    prepTime: "15-20 mins",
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
    prepTime: "25-30 mins",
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

export const FOOD_CATEGORIES = [
  "All",
  "Swallow",
  "Rice & Spaghetti",
  "Proteins",
  "Sides",
  "Drinks",
  "Snacks",
] as const;