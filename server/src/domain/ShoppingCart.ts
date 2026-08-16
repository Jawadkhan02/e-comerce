import { Customer } from "./Customer.js";
import type { Product } from "./Product.js";
import type { Order } from "./Order.js";

interface CartLine {
  product: Product;
  quantity: number;
}

/**
 * ShoppingCart — a mutable wish-list that can be turned into a draft Order.
 *
 * Encapsulation: the internal line items are private and only reachable
 * through `addItem`, `updateQuantity`, `removeItem` and the read-only view
 * `lines()`. Quantities are validated and clamped to available stock.
 */
export class ShoppingCart {
  readonly #owner: Customer;
  #lines: CartLine[] = [];

  constructor(owner: Customer) {
    this.#owner = owner;
  }

  get owner(): Customer {
    return this.#owner;
  }

  addItem(product: Product, quantity = 1): void {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Quantity must be a positive whole number.");
    }
    const existing = this.#lines.find((line) => line.product.id === product.id);
    if (existing) {
      this.updateQuantity(product.id, existing.quantity + quantity);
      return;
    }
    const max = product.getMaxPurchaseQuantity();
    if (max !== null && quantity > max) {
      throw new Error(`Only ${max} unit(s) of "${product.name}" can be added.`);
    }
    if (max === 0) {
      throw new Error(`"${product.name}" is currently out of stock.`);
    }
    this.#lines.push({ product, quantity });
  }

  updateQuantity(productId: string, quantity: number): void {
    const line = this.#lines.find((l) => l.product.id === productId);
    if (!line) throw new Error("Item is not in the cart.");
    if (!Number.isInteger(quantity) || quantity <= 0) {
      this.removeItem(productId);
      return;
    }
    const max = line.product.getMaxPurchaseQuantity();
    if (max !== null && quantity > max) {
      throw new Error(`Only ${max} unit(s) of "${line.product.name}" allowed.`);
    }
    line.quantity = quantity;
  }

  removeItem(productId: string): void {
    this.#lines = this.#lines.filter((l) => l.product.id !== productId);
  }

  /** Directly append a persisted line during store hydration (no validation). */
  restoreLine(product: Product, quantity: number): void {
    this.#lines.push({ product, quantity });
  }

  clear(): void {
    this.#lines = [];
  }

  /** Read-only snapshot of the cart contents. */
  lines(): ReadonlyArray<CartLine> {
    return this.#lines;
  }

  isEmpty(): boolean {
    return this.#lines.length === 0;
  }

  totalQuantity(): number {
    return this.#lines.reduce((sum, l) => sum + l.quantity, 0);
  }

  calculateSubtotal(): number {
    return this.#lines.reduce((sum, l) => sum + l.product.calculatePrice(l.quantity), 0);
  }
}
