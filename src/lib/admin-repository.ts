import type { Product } from '@/services/products';
import type { Category } from '@/services/categories';

export interface AdminVariant {
  id: string;
  remoteId?: string;
  nameEn?: string;
  nameAr?: string;
  attributes: Record<string, string>;
  sku?: string;
  priceAdjustment: number;
  stock: number;
  active: boolean;
  image?: string;
}

export interface AdminProduct extends Product {
  remoteId?: string;
  remoteRevision?: number;
  removedVariantIds?: string[];
  slug: string;
  descriptionEn?: string;
  descriptionAr?: string;
  sku?: string;
  active: boolean;
  featured?: boolean;
  trending?: boolean;
  flashSale?: boolean;
  displayOrder?: number;
  stock: number;
  mediaIds?: string[];
  /** Supabase media asset UUIDs used only for admin mutations. */
  mediaAssetIds?: string[];
  documents?: Array<{ mediaId: string; label: string }>;
  variants?: AdminVariant[];
}

export interface AdminCategory extends Category {
  descriptionEn?: string;
  descriptionAr?: string;
  active: boolean;
  showOnHomepage: boolean;
  showInNavigation: boolean;
  displayOrder: number;
  parentId?: string;
  navLabelEn?: string;
  navLabelAr?: string;
  navDestination?: string;
  imagePosition?: 'top' | 'center' | 'bottom';
}

export interface AdminBanner {
  id: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  ctaLabelEn: string;
  ctaLabelAr: string;
  destination: string;
  desktopImage: string;
  mobileImage: string;
  enabled: boolean;
  displayOrder: number;
}

export type HomepageSectionId = 'categories' | 'flash-sale' | 'best-sellers' | 'trending' | 'new-arrivals' | 'electronics' | 'promotions';
export interface HomepageSection {
  id: HomepageSectionId;
  visible: boolean;
  displayOrder: number;
  titleEn?: string;
  titleAr?: string;
  productIds?: string[];
  subtitleEn?: string;
  subtitleAr?: string;
  maxProducts?: number;
  theme?: 'default' | 'purple' | 'orange' | 'yellow';
}

export interface StoreSettings {
  displayName: string;
  contactPhone: string;
  contactEmail: string;
  deliveryInfo: string;
  deliveryMessageEn: string;
  deliveryMessageAr: string;
  announcementEn: string;
  announcementAr: string;
  announcementVisible: boolean;
  freeDeliveryThreshold?: number;
}

export interface AdminStoreData {
  version: 2;
  products: AdminProduct[];
  categories: AdminCategory[];
  banners: AdminBanner[];
  homepageSections: HomepageSection[];
  whatsappNumber: string;
  storeSettings: StoreSettings;
  updatedAt: string;
}

const defaultSections = (): HomepageSection[] => [
  { id: 'categories', visible: true, displayOrder: 0 },
  { id: 'flash-sale', visible: true, displayOrder: 1 },
  { id: 'best-sellers', visible: true, displayOrder: 2 },
  { id: 'trending', visible: true, displayOrder: 3 },
  { id: 'new-arrivals', visible: true, displayOrder: 4 },
  { id: 'electronics', visible: true, displayOrder: 5 },
  { id: 'promotions', visible: true, displayOrder: 6 },
];

export const createSeedStore = (): AdminStoreData => ({
  version: 2,
  products: [],
  categories: [],
  banners: [],
  homepageSections: defaultSections(),
  whatsappNumber: '',
  storeSettings: { displayName: 'Your Store', contactPhone: '', contactEmail: '', deliveryInfo: '', deliveryMessageEn: '', deliveryMessageAr: '', announcementEn: '', announcementAr: '', announcementVisible: true },
  updatedAt: new Date(0).toISOString(),
});

/**
 * Compatibility shell for legacy UI branches. It deliberately has no browser
 * persistence: Supabase is the CMS source of truth for every real session.
 */
let transientStore = createSeedStore();
export const localAdminRepository = {
  read: () => transientStore,
  save: (data: AdminStoreData) => { transientStore = data; },
  reset: () => { transientStore = createSeedStore(); return transientStore; },
};
