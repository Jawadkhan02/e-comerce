import { Product, type ProductCategory } from "./Product.js";

/**
 * PhysicalProduct — has stock and physical dimensions/weight, requires shipping.
 * Encapsulation: `#stock` is truly private; inventory can only change through
 * `deductStock()` / `restock()`, which guarantee stock never goes negative.
 */
export class PhysicalProduct extends Product {
  #stock: number;
  readonly #weightKg: number;
  readonly #dimensions: string;

  constructor(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    stock: number,
    weightKg: number,
    dimensions: string,
    restoreId?: string
  ) {
    super(name, description, basePrice, category, image, emoji, restoreId);
    this.#stock = Math.max(0, Math.floor(stock));
    this.#weightKg = weightKg;
    this.#dimensions = dimensions;
  }

  getType(): string {
    return "physical";
  }

  calculatePrice(quantity: number): number {
    return this._basePrice * quantity;
  }

  requiresShipping(): boolean {
    return true;
  }

  getStock(): number {
    return this.#stock;
  }

  getMaxPurchaseQuantity(): number {
    return this.#stock;
  }

  get weightKg(): number {
    return this.#weightKg;
  }

  /** Physical goods carry shipping weight. */
  getWeightKg(): number {
    return this.#weightKg;
  }

  /** Reserve stock for an order — throws rather than ever going negative. */
  deductStock(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Invalid quantity ${quantity}.`);
    }
    if (quantity > this.#stock) {
      throw new Error(
        `Only ${this.#stock} unit(s) of "${this._name}" in stock, ${quantity} requested.`
      );
    }
    this.#stock -= quantity;
  }

  restock(quantity: number): void {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Invalid restock quantity ${quantity}.`);
    }
    this.#stock += quantity;
  }

  describeProduct(): Record<string, string | number> {
    return {
      weightKg: this.#weightKg,
      dimensions: this.#dimensions,
      stock: this.#stock,
    };
  }
}

/**
 * DigitalProduct — no physical shipping, delivered via a download/access key.
 */
export class DigitalProduct extends Product {
  #downloadLink: string;

  constructor(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    downloadLink: string,
    restoreId?: string
  ) {
    super(name, description, basePrice, category, image, emoji, restoreId);
    this.#downloadLink = downloadLink;
  }

  getType(): string {
    return "digital";
  }

  calculatePrice(quantity: number): number {
    return this._basePrice * quantity;
  }

  requiresShipping(): boolean {
    return false;
  }

  getStock(): number | null {
    return null;
  }

  getMaxPurchaseQuantity(): number {
    return 5;
  }

  get downloadLink(): string {
    return this.#downloadLink;
  }

  describeProduct(): Record<string, string | number> {
    return { downloadLink: this.#downloadLink };
  }
}

export type BillingCycle = "monthly" | "yearly";

/**
 * SubscriptionProduct — recurring billing, auto-renewal, cycle-aware pricing.
 */
export class SubscriptionProduct extends Product {
  #billingCycle: BillingCycle;
  #autoRenew: boolean;

  constructor(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    billingCycle: BillingCycle,
    autoRenew = true,
    restoreId?: string
  ) {
    super(name, description, basePrice, category, image, emoji, restoreId);
    this.#billingCycle = billingCycle;
    this.#autoRenew = autoRenew;
  }

  getType(): string {
    return "subscription";
  }

  /**
   * Subscriptions bill the monthly rate; yearly plans are 2 months free.
   * The order simply calls calculatePrice() — it doesn't know this logic.
   */
  calculatePrice(quantity: number): number {
    const months = this.#billingCycle === "yearly" ? 10 : 1;
    return this._basePrice * months * quantity;
  }

  requiresShipping(): boolean {
    return false;
  }

  getStock(): number | null {
    return null;
  }

  getMaxPurchaseQuantity(): number {
    return 5;
  }

  get billingCycle(): BillingCycle {
    return this.#billingCycle;
  }

  get autoRenew(): boolean {
    return this.#autoRenew;
  }

  toggleAutoRenew(): void {
    this.#autoRenew = !this.#autoRenew;
  }

  describeProduct(): Record<string, string | number> {
    return {
      billingCycle: this.#billingCycle,
      autoRenew: this.#autoRenew ? "yes" : "no",
      monthsBilled: this.#billingCycle === "yearly" ? 10 : 1,
    };
  }
}
