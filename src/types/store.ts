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
  seoSlug?: string;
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
  sides?: number;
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

export interface Testimonial {
  id: string;
  customerName: string;
  city: string;
  occasion: string;
  editionTitle: string;
  quote: string;
  rating: number;
  privateOrder?: boolean;
  active: boolean;
}

export interface CustomerUploadedPhoto {
  id: string;
  url: string;
  name: string;
  caption?: string;
  uploadedAt: string;
}

export interface ProofPageItem {
  id: string;
  pageNumber: number;
  label: string;
  imageUrl: string;
}

export interface ProofFeedbackItem {
  id: string;
  createdAt: string;
  author: "client" | "studio";
  pageNumber?: number;
  comment: string;
}

export interface FriendWishItem {
  id: string;
  createdAt: string;
  senderName: string;
  relation: string;
  message: string;
  photoUrl?: string;
}

export type OrderStatus =
  | "new"
  | "contacted"
  | "designing"
  | "proof_sent"
  | "printed_shipped";

export type ProofApprovalStatus =
  | "not_uploaded"
  | "ready_for_review"
  | "changes_requested"
  | "approved_for_print";

export interface OrderInquiry {
  id: string;
  createdAt: string;
  customerName: string;
  phone: string;
  email?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  occasion: string;
  occasionDate?: string;
  pinCode?: string;
  designId: string;
  designTitle: string;
  packageId: string;
  packageName: string;
  totalPages: number;
  extraPages: number;
  copies?: number;
  shippingCost?: number;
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

  // Direct camera-roll photo uploads
  uploadedPhotos?: CustomerUploadedPhoto[];

  // UPI booking / payment screenshot verification
  paymentOption?: "pay_after_dm" | "slot_advance" | "full_upi";
  paymentDeclaredAmount?: number;
  paymentUtr?: string;
  paymentScreenshotUrl?: string;
  paymentVerified?: boolean;

  // 3D Draft Proofing & Revision Portal
  proofStatus?: ProofApprovalStatus;
  proofPages?: ProofPageItem[];
  proofFeedback?: ProofFeedbackItem[];

  // Viral Group-Gift Friend Wishes Collector
  friendWishes?: FriendWishItem[];

  // Courier Shipping Info
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}

export interface BrandSettings {
  brandName: string;
  tagline: string;
  subTagline: string;
  instagramHandle: string;
  whatsappNumber: string;
  supportEmail?: string;
  businessAddress?: string;
  extraSpreadPrice: number;
  shippingCharge?: number;
  freeShippingBulkQty?: number;
  shippingNote: string;
  privacyPromise: string;

  // Urgency & Delivery Estimator
  weeklySlotsTotal: number;
  weeklySlotsRemaining: number;
  batchLabel: string;
  standardProofDays: number;
  standardDeliveryDays: number;

  // UPI Checkout Settings
  upiId: string;
  upiPayeeName: string;
  slotAdvanceAmount: number;

  // Instant Owner Alerts (Telegram / Webhook)
  notificationWebhookUrl: string;
  telegramBotToken: string;
  telegramChatId: string;
}

export interface CustomerProfile {
  phoneDigits: string;
  customerName: string;
  phone: string;
  email?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  wishlist: string[];
  totalOrders?: number;
}

export interface StoreData {
  settings: BrandSettings;
  promoBanner: PromoBanner;
  designs: MagazineDesign[];
  packages: ServicePackage[];
  addons: ServiceAddon[];
  coupons: DiscountCoupon[];
  testimonials: Testimonial[];
  orders: OrderInquiry[];
}
