export type ProductType = "physical" | "digital" | "subscription";
export type Category = "electronics" | "fashion" | "home" | "media" | "software" | "wellness";

export interface Product {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  category: Category;
  image: string;
  emoji: string;
  type: ProductType;
  stock: number | null;
  extra: Record<string, string | number>;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  tier: string;
  tierBadge: string;
  tierColor: string;
  discountPercent: number;
  walletBalance: number;
  ordersCount: number;
  description: string;
  createdAt: string;
}

export interface DeliveryMethod {
  id: string;
  name: string;
  type: string;
  icon: string;
  color: string;
  baseRate: number;
  perKgRate: number;
  days: number;
  description: string;
}

export interface PaymentMethod {
  id: string;
  label: string;
  type: string;
  maskedDetail: string;
}

export interface Discount {
  code: string;
  description: string;
  type: string;
  summary: string;
}

export interface CartLine {
  product: Product;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  lines: CartLine[];
  totalQuantity: number;
  subtotal: number;
}

export type OrderStatus =
  | "CREATED"
  | "CONFIRMED"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export interface Breakdown {
  subtotal: number;
  shipping: number;
  tax: number;
  customerDiscount: number;
  promoDiscount: number;
  total: number;
}

export interface HistoryEntry {
  status: OrderStatus;
  at: string;
}

export interface Invoice {
  number: string;
  lines: { name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  issuedAt: string;
}

export interface Refund {
  id: string;
  amount: number;
  reason: string;
  issuedAt: string;
}

export interface Order {
  id: string;
  shortId: string;
  status: OrderStatus;
  customer: Customer;
  items: {
    product: Product;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    locked: boolean;
  }[];
  delivery: DeliveryMethod;
  payment: PaymentMethod | null;
  discounts: Discount[];
  breakdown: Breakdown;
  invoice: Invoice | null;
  refund: Refund | null;
  notes: string;
  history: HistoryEntry[];
  createdAt: string;
}
