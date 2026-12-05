export type CategoryId =
  | 'all'
  | 'keyboards'
  | 'mice'
  | 'monitors'
  | 'drones'
  | 'audio'
  | 'vr'
  | 'desk';

export interface CategoryItem {
  id: Exclude<CategoryId, 'all'>;
  name: string;
  image: string;
  itemCount: number;
}

export interface ProductVariant {
  id: string;
  label: string;
  priceDelta?: number;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  image: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isDeal: boolean;
  isNewArrival?: boolean;
  shortDesc: string;
  specs: { label: string; value: string }[];
  variants: ProductVariant[];
}

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  image: string;
  targetCategory: CategoryId;
  featuredProductId: string;
}

export interface CartItem {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export interface BrandItem {
  id: string;
  name: string;
  tagline: string;
}

export interface OrderRecord {
  id: string;
  date: string;
  status: 'Confirmed' | 'Preparing Shipment' | 'In Transit' | 'Delivered';
  customerName: string;
  email: string;
  address: string;
  paymentMethod: 'Card' | 'Apple Pay' | 'Cash on Delivery';
  items: {
    name: string;
    variant: string;
    quantity: number;
    price: number;
  }[];
  total: number;
}
