export interface FoodItem {
  _id?: string;
  id?: string;
  vendorId?: string;
  name: string;
  category: string;
  price: number;
  packagingFee?: number;
  packFee?: number;
  isCombo?: boolean;
  description: string;
  image: string;
  imageUrl?: string;
  img?: string;
}

export interface TrayItem {
  item: FoodItem;
  quantity: number;
}

export interface VendorProfile {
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

export interface SavedOrderSnapshot {
  ref: string;
  vendorId: string;
  vendorName: string;
  items: TrayItem[];
  total: number;
  createdAt: string;
}

export function getItemId(item: FoodItem): string {
  return item._id || item.id || item.name;
}

export function getPackagingFee(item: FoodItem): number {
  const raw = item.packagingFee ?? item.packFee ?? 0;
  return typeof raw === "number" && raw > 0 ? raw : 0;
}

export function isComboItem(item: FoodItem): boolean {
  if (typeof item.isCombo === "boolean") return item.isCombo;
  return /combo|tray|pack|special|bundle/i.test(`${item.name} ${item.category}`);
}

export function resolveItemImage(item: FoodItem): string {
  const raw = item.image || item.imageUrl || item.img || "";
  return typeof raw === "string" ? raw.replace("http://", "https://") : "";
}