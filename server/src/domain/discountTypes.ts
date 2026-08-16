import { Discount } from "./Discount.js";
import type { Order } from "./Order.js";

/** N% off the pre-discount subtotal. */
export class PercentageDiscount extends Discount {
  readonly #percent: number;

  constructor(code: string, percent: number) {
    super(code, `${percent}% off your order`);
    this.#percent = percent;
  }

  getType(): string {
    return "percentage";
  }
  get percent(): number {
    return this.#percent;
  }
  getSummary(): string {
    return `${this.#percent}% off`;
  }
  isValid(): boolean {
    return this.#percent > 0;
  }
  applyTo(order: Order): number {
    return (order.calculateSubtotal() * this.#percent) / 100;
  }
}

/** Flat $X off, only when the order meets a minimum spend. */
export class FixedAmountDiscount extends Discount {
  readonly #amount: number;
  readonly #minSubtotal: number;

  constructor(code: string, amount: number, minSubtotal = 0) {
    super(code, `$${amount.toFixed(2)} off your order`);
    this.#amount = amount;
    this.#minSubtotal = minSubtotal;
  }

  getType(): string {
    return "fixed";
  }
  get amount(): number {
    return this.#amount;
  }
  get minSubtotal(): number {
    return this.#minSubtotal;
  }
  getSummary(): string {
    return `$${this.#amount.toFixed(2)} off`;
  }
  isValid(order: Order): boolean {
    return order.calculateSubtotal() >= this.#minSubtotal;
  }
  applyTo(order: Order): number {
    return Math.min(this.#amount, order.calculateSubtotal());
  }
}

/**
 * Buy-one-get-one: for every pair of the target product bought, one is free.
 * Only applies if that product is actually in the order.
 */
export class BuyOneGetOneDiscount extends Discount {
  readonly #productId: string;
  readonly #productName: string;
  readonly #unitPrice: number;

  constructor(productId: string, productName: string, unitPrice: number) {
    super("BOGO", `Buy one "${productName}", get one free`);
    this.#productId = productId;
    this.#productName = productName;
    this.#unitPrice = unitPrice;
  }

  getType(): string {
    return "bogo";
  }
  get productId(): string {
    return this.#productId;
  }
  get productName(): string {
    return this.#productName;
  }
  get unitPrice(): number {
    return this.#unitPrice;
  }
  getSummary(): string {
    return `BOGO — ${this.#productName}`;
  }
  isValid(order: Order): boolean {
    return order.items.some((item) => item.product.id === this.#productId);
  }
  applyTo(order: Order): number {
    const target = order.items.find((item) => item.product.id === this.#productId);
    if (!target) return 0;
    const freeUnits = Math.floor(target.quantity / 2);
    return freeUnits * this.#unitPrice;
  }
}

/** Seasonal promo active only inside a date window. */
export class SeasonalDiscount extends Discount {
  readonly #percent: number;
  readonly #startsOn: Date;
  readonly #endsOn: Date;

  constructor(code: string, percent: number, startsOn: Date, endsOn: Date) {
    super(code, `${percent}% off — limited time only`);
    this.#percent = percent;
    this.#startsOn = startsOn;
    this.#endsOn = endsOn;
  }

  getType(): string {
    return "seasonal";
  }
  get percent(): number {
    return this.#percent;
  }
  get startsOn(): Date {
    return this.#startsOn;
  }
  get endsOn(): Date {
    return this.#endsOn;
  }
  getSummary(): string {
    return `${this.#percent}% off (seasonal)`;
  }
  isValid(): boolean {
    const now = new Date();
    return now >= this.#startsOn && now <= this.#endsOn;
  }
  applyTo(order: Order): number {
    return (order.calculateSubtotal() * this.#percent) / 100;
  }
}
