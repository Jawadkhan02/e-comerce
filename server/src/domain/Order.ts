import { Customer } from "./Customer.js";
import { OrderItem } from "./OrderItem.js";
import { OrderStatus, STATUS_FLOW } from "./OrderStatus.js";
import type { PaymentMethod } from "./PaymentMethod.js";
import type { PaymentReceipt } from "./PaymentReceipt.js";
import type { DeliveryMethod } from "./DeliveryMethod.js";
import type { Discount } from "./Discount.js";
import { Invoice } from "./Invoice.js";
import { Refund } from "./Refund.js";
import type { Product } from "./Product.js";

export interface OrderBreakdown {
  subtotal: number;
  shipping: number;
  tax: number;
  customerDiscount: number;
  promoDiscount: number;
  total: number;
}

export interface OrderHistoryEntry {
  status: OrderStatus;
  at: Date;
}

export interface OrderRestoreData {
  id: string;
  createdAt: Date;
  status: OrderStatus;
  notes: string;
  history: OrderHistoryEntry[];
  items: OrderItem[];
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod | null;
  paymentReceipt: PaymentReceipt | null;
  invoice: Invoice | null;
  refund: Refund | null;
  discounts: Discount[];
}

/**
 * Order — the heart of the system.
 *
 * ENCAPSULATION: `#items`, `#status`, `#paymentReceipt`, `#invoice` and
 * `#refund` are private. There are no setters — every state change happens
 * through a named operation that enforces the business rules.
 *
 * BUSINESS RULES enforced here:
 *  - An order with no items cannot be confirmed.
 *  - A delivered order cannot be cancelled or refunded.
 *  - A cancelled order cannot be shipped.
 *  - A payment cannot be refunded twice.
 *  - A discount cannot make the order total negative.
 *  - Stock is only reserved at confirm and returned on cancel/refund.
 *
 * COMPOSITION: an Order owns its OrderItems — the lines have no life outside
 * the order that contains them.
 */
export class Order {
  readonly #id: string;
  readonly #customer: Customer;
  readonly #items: OrderItem[] = [];
  readonly #history: OrderHistoryEntry[] = [];
  readonly #createdAt: Date;
  readonly #deliveryMethod: DeliveryMethod;
  #paymentMethod: PaymentMethod | null = null;
  #paymentReceipt: PaymentReceipt | null = null;
  #invoice: Invoice | null = null;
  #refund: Refund | null = null;
  #discounts: Discount[] = [];
  #status: OrderStatus = OrderStatus.CREATED;
  #notes = "";

  constructor(customer: Customer, deliveryMethod: DeliveryMethod, restore?: OrderRestoreData) {
    this.#id = restore?.id ?? crypto.randomUUID();
    this.#customer = customer;
    this.#deliveryMethod = restore?.deliveryMethod ?? deliveryMethod;
    this.#createdAt = restore?.createdAt ?? new Date();
    if (restore) {
      this.#items.push(...restore.items);
      this.#history.push(...restore.history);
      this.#status = restore.status;
      this.#notes = restore.notes;
      this.#paymentMethod = restore.paymentMethod;
      this.#paymentReceipt = restore.paymentReceipt;
      this.#invoice = restore.invoice;
      this.#refund = restore.refund;
      this.#discounts = [...restore.discounts];
    } else {
      this.#record(OrderStatus.CREATED);
    }
  }

  // ---------------------------------------------------------------- getters
  get id(): string {
    return this.#id;
  }
  get customer(): Customer {
    return this.#customer;
  }
  get items(): ReadonlyArray<OrderItem> {
    return this.#items;
  }
  get deliveryMethod(): DeliveryMethod {
    return this.#deliveryMethod;
  }
  get paymentMethod(): PaymentMethod | null {
    return this.#paymentMethod;
  }
  get paymentReceipt(): PaymentReceipt | null {
    return this.#paymentReceipt;
  }
  get status(): OrderStatus {
    return this.#status;
  }
  get createdAt(): Date {
    return this.#createdAt;
  }
  get history(): ReadonlyArray<OrderHistoryEntry> {
    return this.#history;
  }
  get invoice(): Invoice | null {
    return this.#invoice;
  }
  get refundRecord(): Refund | null {
    return this.#refund;
  }
  get notes(): string {
    return this.#notes;
  }
  get discounts(): ReadonlyArray<Discount> {
    return this.#discounts;
  }

  // ------------------------------------------------- line-item operations
  addItem(product: Product, quantity: number): void {
    this.#requireStatus(OrderStatus.CREATED, "Items can only be changed while the order is still a draft.");
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Quantity must be a positive whole number.");
    }
    const max = product.getMaxPurchaseQuantity();
    if (max !== null && quantity > max) {
      throw new Error(`Only ${max} unit(s) of "${product.name}" allowed per order.`);
    }
    if (max === 0) {
      throw new Error(`"${product.name}" is currently out of stock.`);
    }
    const existing = this.#items.find((item) => item.product.id === product.id);
    if (existing) {
      throw new Error(`"${product.name}" is already in the order — remove it first to change the quantity.`);
    }
    this.#items.push(new OrderItem(product, quantity, product.basePrice));
  }

  removeItem(productId: string): void {
    this.#requireStatus(OrderStatus.CREATED, "Items can only be changed while the order is still a draft.");
    const idx = this.#items.findIndex((item) => item.product.id === productId);
    if (idx === -1) throw new Error("Item not found in this order.");
    this.#items.splice(idx, 1);
  }

  // ----------------------------------------------------------- discounts
  addDiscount(discount: Discount): void {
    this.#requireStatus(OrderStatus.CREATED, "Discounts can only be applied while the order is a draft.");
    if (this.#discounts.some((d) => d.code === discount.code)) {
      throw new Error(`Discount code ${discount.code} already applied.`);
    }
    if (!discount.isValid(this)) {
      throw new Error(`Discount code ${discount.code} is not valid for this order.`);
    }
    this.#discounts.push(discount);
  }

  clearDiscounts(): void {
    this.#requireStatus(OrderStatus.CREATED, "Discounts can only be changed while the order is a draft.");
    this.#discounts = [];
  }

  // ------------------------------------------------------- price calculation
  calculateSubtotal(): number {
    return this.#items.reduce((sum, item) => sum + item.getSubtotal(), 0);
  }

  calculateTotalWeightKg(): number {
    return this.#items.reduce(
      (sum, item) => sum + item.product.getWeightKg() * item.quantity,
      0
    );
  }

  calculateShipping(): number {
    if (this.#customer.hasFreeShipping(this)) return 0;
    return this.#deliveryMethod.calculateShippingCost(this.calculateTotalWeightKg());
  }

  calculateTax(): number {
    const TAX_RATE = 0.1;
    return (this.calculateSubtotal() + this.calculateShipping()) * TAX_RATE;
  }

  calculateCustomerDiscount(): number {
    return (
      this.calculateSubtotal() *
      (this.#customer.calculateDiscountPercent() / 100)
    );
  }

  calculatePromoDiscount(): number {
    return this.#discounts.reduce(
      (sum, discount) => sum + (discount.isValid(this) ? discount.applyTo(this) : 0),
      0
    );
  }

  /**
   * Single source of truth for every money figure shown in the UI.
   * The promo discount is clamped so the final total can never go negative
   * — "a discount cannot make the order total negative".
   */
  getBreakdown(): OrderBreakdown {
    const subtotal = this.calculateSubtotal();
    const shipping = this.calculateShipping();
    const tax = this.calculateTax();
    const customerDiscount = this.calculateCustomerDiscount();
    const headroom = subtotal + shipping + tax - customerDiscount;
    const promoDiscount = Math.min(this.calculatePromoDiscount(), Math.max(0, headroom));
    const total = Math.max(0, subtotal + shipping + tax - customerDiscount - promoDiscount);
    return { subtotal, shipping, tax, customerDiscount, promoDiscount, total };
  }

  calculateTotal(): number {
    return this.getBreakdown().total;
  }

  // ----------------------------------------------------------- lifecycle
  confirm(): void {
    this.#requireStatus(OrderStatus.CREATED, "Only draft orders can be confirmed.");
    if (this.#items.length === 0) {
      throw new Error("An order with no items cannot be confirmed.");
    }
    if (this.calculateTotal() <= 0) {
      throw new Error("Discounts cannot reduce the order total to zero or below.");
    }
    for (const item of this.#items) {
      item.product.deductStock(item.quantity);
      item.lock();
    }
    this.#transition(OrderStatus.CONFIRMED);
  }

  pay(paymentMethod: PaymentMethod): void {
    this.#requireStatus(OrderStatus.CONFIRMED, "Order must be confirmed before it can be paid.");
    if (this.#items.length === 0) {
      throw new Error("An order with no items cannot be paid.");
    }
    const total = this.calculateTotal();
    if (total <= 0) throw new Error("Order total must be positive before payment.");
    this.#paymentReceipt = paymentMethod.processPayment(total);
    this.#paymentMethod = paymentMethod;
    this.#invoice = Invoice.generate(this);
    this.#transition(OrderStatus.PAID);
  }

  process(): void {
    this.#requireStatus(OrderStatus.PAID, "Only paid orders can enter processing.");
    this.#transition(OrderStatus.PROCESSING);
  }

  ship(): void {
    this.#requireStatus(OrderStatus.PROCESSING, "A cancelled or undeliverable order cannot be shipped.");
    this.#transition(OrderStatus.SHIPPED);
  }

  deliver(): void {
    this.#requireStatus(OrderStatus.SHIPPED, "Only shipped orders can be delivered.");
    this.#transition(OrderStatus.DELIVERED);
  }

  cancel(reason = "Cancelled by customer"): void {
    if (
      this.#status !== OrderStatus.CREATED &&
      this.#status !== OrderStatus.CONFIRMED
    ) {
      throw new Error(
        `Order in state ${this.#status} cannot be cancelled. Only draft or confirmed orders can be cancelled.`
      );
    }
    this.#notes = reason;
    this.#restockItems();
    this.#transition(OrderStatus.CANCELLED, [OrderStatus.CREATED, OrderStatus.CONFIRMED]);
  }

  refund(reason = "Customer requested a refund"): void {
    const paidStates = [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED];
    if (!paidStates.includes(this.#status)) {
      throw new Error(
        `Order in state ${this.#status} cannot be refunded. Only paid, processing or shipped orders can be refunded.`
      );
    }
    if (!this.#paymentReceipt || !this.#paymentMethod) {
      throw new Error("No payment exists to refund.");
    }
    // Guards the "cannot be refunded twice" rule at the payment layer too.
    this.#paymentMethod.refundPayment(this.#paymentReceipt);
    this.#refund = new Refund(this.#id, this.calculateTotal(), reason);
    this.#refund.markProcessed();
    this.#restockItems();
    this.#transition(OrderStatus.REFUNDED, [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED]);
  }

  // ------------------------------------------------------------- helpers
  #record(status: OrderStatus): void {
    this.#history.push({ status, at: new Date() });
  }

  #requireStatus(expected: OrderStatus, message: string): void {
    if (this.#status !== expected) {
      throw new Error(`${message} (current state: ${this.#status})`);
    }
  }

  #transition(next: OrderStatus, allowedFrom: ReadonlyArray<OrderStatus> = []): void {
    const from = this.#status;
    let valid: boolean;
    if (allowedFrom.length > 0) {
      valid = allowedFrom.includes(from);
    } else {
      const fromIdx = STATUS_FLOW.indexOf(from);
      const toIdx = STATUS_FLOW.indexOf(next);
      valid = fromIdx !== -1 && toIdx !== -1 && toIdx > fromIdx;
    }
    if (!valid) {
      throw new Error(`Illegal state transition: ${from} → ${next}`);
    }
    this.#status = next;
    this.#record(next);
  }

  #restockItems(): void {
    for (const item of this.#items) {
      item.product.restock(item.quantity);
    }
  }
}
