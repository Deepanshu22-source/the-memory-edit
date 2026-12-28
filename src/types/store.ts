export interface MagazineSpread {
  id: string;
  pageLabel: string;
  heading: string;
  handwrittenNote: string;
  storyExcerpt: string;
  layoutStyle: "editorial" | "scrapbook" | "collage" | "letter";
  accentQuote?: string;
  leftImage?: string;
  rightImage?: string;
}

export interface MagazineDesign {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  tagline: string;
  description: string;
  coverImage: string;
  backCoverImage?: string;
  fullBleedCover?: boolean;
  instagramUrl?: string;
  coverBg: string;
  accentColor: string;
  spineColor: string;
  badge?: string;
  startingPrice: number;
  recommendedPages: number;
  active: boolean;
  featured: boolean;
  spreads: MagazineSpread[];
}

export interface ServicePackage {
  id: string;
  name: string;
  tagline: string;
  pages: number;
  price: number;
  originalPrice?: number;
  deliveryDays: string;
  features: string[];
  popular: boolean;
  active: boolean;
}

export interface ServiceAddon {
  id: string;
  name: string;
  description: string;
  price: number;
  badge?: string;
  active: boolean;
}

export interface PromoBanner {
  enabled: boolean;
  badge: string;
  message: string;
  couponCode: string;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  type: "percentage" | "flat";
  value: number;
  minOrderAmount: number;
  label: string;
  active: boolean;
}

export type OrderStatus =
  | "new"
  | "contacted"
  | "designing"
  | "proof_sent"
  | "printed_shipped";

export interface OrderInquiry {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  email?: string;
  occasion: string;
  occasionDate?: string;
  designId: string;
  designTitle: string;
  packageId: string;
  packageName: string;
  totalPages: number;
  extraPages: number;
  customCoverTitle: string;
  customCoverSubtitle: string;
  coverColor: string;
  selectedAddons: { id: string; name: string; price: number }[];
  keepPrivate: boolean;
  driveLink?: string;
  storyNotes?: string;
  couponCode?: string;
  subtotal: number;
  discountAmount: number;
  finalTotal: number;
  status: OrderStatus;
}

export interface BrandSettings {
  brandName: string;
  tagline: string;
  subTagline: string;
  instagramHandle: string;
  whatsappNumber: string;
  extraSpreadPrice: number;
  shippingNote: string;
  privacyPromise: string;
}

export interface StoreData {
  settings: BrandSettings;
  promoBanner: PromoBanner;
  designs: MagazineDesign[];
  packages: ServicePackage[];
  addons: ServiceAddon[];
  coupons: DiscountCoupon[];
  orders: OrderInquiry[];
}
