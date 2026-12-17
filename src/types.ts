export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  shortDescription?: string;
  fullDescription?: string;
  price: number;
  promotionalPrice?: number;
  stock?: number;
  sku: string;
  image: string;
  secondaryImages?: string[];
  status?: 'active' | 'inactive';
  isNew?: boolean;
  isBestSeller?: boolean;
  featured?: boolean;
  notes?: {
    top: string[];
    heart: string[];
    base: string[];
  };
  reviews?: Review[];
  createdAt?: any;
  updatedAt?: any;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: any;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  status: 'active' | 'inactive';
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  status: 'active' | 'inactive';
}

export interface CartItem extends Product {
  quantity: number;
}

export interface UserPermissions {
  dashboard?: boolean;
  products?: boolean;
  inventory?: boolean;
  categories?: boolean;
  brands?: boolean;
  notes?: boolean;
  customers?: boolean;
  admins?: boolean;
  coupons?: boolean;
  orders?: boolean;
  abandoned?: boolean;
  marketing?: boolean;
  reports?: boolean;
  settings?: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  whatsapp: string;
  phone?: string;
  cpf?: string;
  birthDate?: string;
  address?: {
    cep: string;
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  role?: 'admin' | 'client';
  status?: 'active' | 'inactive' | 'pending' | 'ativo' | 'pausado' | 'adicionado';
  department?: string;
  jobTitle?: string;
  permissions?: UserPermissions;
  loyaltyPoints?: number;
  loyaltyTier?: 'bronze' | 'silver' | 'gold' | 'platinum';
  preferences?: {
    newsletter: boolean;
    smsMarketing: boolean;
    fragrancePreferences: string[];
    favoriteBrands: string[];
  };
  createdAt?: any;
  updatedAt?: any;
}

export interface Coupon {
  id?: string;
  name?: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  startDate?: string;
  endDate?: string;
  maxUses?: number;
  minPurchase?: number;
  status?: 'active' | 'inactive';
  createdAt?: any;
  updatedAt?: any;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'awaiting_payment' | 'payment_confirmed' | 'separation' | 'generating_label';
  customerName: string;
  customerEmail: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
  createdAt: any;
  updatedAt: any;
}

export interface AbandonedCart {
  id: string;
  email: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'recovered';
  createdAt: any;
  updatedAt: any;
}

export interface StoreSettings {
  name: string;
  phone: string;
  email: string;
  address: string;
  returnPolicy: string;
  paymentMethods: {
    pix: boolean;
    card: boolean;
    boleto: boolean;
  };
  orderConfirmationText: string;
  socialMedia?: {
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
  };
}

export interface FragranceNote {
  id: string;
  name: string;
  type: 'top' | 'heart' | 'base';
  description?: string;
  status: 'active' | 'inactive';
  createdAt?: any;
}

export interface Campaign {
  id: string;
  name: string;
  type: 'email' | 'discount' | 'banner';
  status: 'active' | 'inactive' | 'scheduled' | 'completed';
  startDate: string;
  endDate: string;
  description?: string;
  targetAudience?: string;
  createdAt?: any;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  details: string;
  timestamp: any;
}
