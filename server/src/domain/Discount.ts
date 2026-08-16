import type { Order } from "./Order.js";

/**
 * Abstract Discount (Strategy pattern).
 *
 * Polymorphism: the order applies *any* discount by calling
 * `discount.applyTo(order)` — it never inspects the discount's concrete type.
 * Adding a new discount type never requires touching Order's code.
 */
export abstract class Discount {
  protected readonly _code: string;
  protected readonly _description: string;

  constructor(code: string, description: string) {
    this._code = code.toUpperCase();
    this._description = description;
  }

  get code(): string {
    return this._code;
  }
  get description(): string {
    return this._description;
  }

  abstract getType(): string;
  abstract getSummary(): string;
  abstract isValid(order: Order): boolean;
  /** How much money this discount saves on the given order (≥ 0). */
  abstract applyTo(order: Order): number;
}
