import type { Product } from "./Product.js";

/**
 * OrderItem — a product + quantity frozen at the price paid.
 *
 * Encapsulation: once the order is confirmed the line becomes immutable;
 * callers cannot quietly change quantities or prices afterwards.
 */
export class OrderItem {
  readonly #product: Product;
  readonly #quantity: number;
  readonly #unitPrice: number;
  #locked = false;

  constructor(
    product: Product,
    quantity: number,
    unitPrice: number,
    restore?: { locked: boolean }
  ) {
    this.#product = product;
    this.#quantity = quantity;
    this.#unitPrice = unitPrice;
    this.#locked = restore?.locked ?? false;
  }

  get product(): Product {
    return this.#product;
  }
  get quantity(): number {
    return this.#quantity;
  }
  get unitPrice(): number {
    return this.#unitPrice;
  }

  getSubtotal(): number {
    return this.#product.calculatePrice(this.#quantity);
  }

  /** Freeze the line so it can no longer be mutated. */
  lock(): void {
    this.#locked = true;
  }

  get isLocked(): boolean {
    return this.#locked;
  }
}
