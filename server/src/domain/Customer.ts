import { User, type UserRestoreData } from "./User.js";
import { Order } from "./Order.js";

/** Snapshot used to reconstruct a Customer when the store is hydrated. */
export interface CustomerRestoreData extends UserRestoreData {
  walletBalance: number;
}

/**
 * Abstract customer.
 *
 * Abstraction: every customer type shares the concept of "how much of a
 * discount do you give this shopper", but the exact rule is left to each
 * subclass via `calculateDiscountPercent()` and `hasFreeShipping()`.
 *
 * Encapsulation: the wallet balance is private — money may only leave or
 * enter through `debit()` / `credit()` and can never go negative.
 */
export abstract class Customer extends User {
  protected _walletBalance: number;
  protected readonly _orders: Order[] = [];

  constructor(
    name: string,
    email: string,
    password: string,
    initialBalance: number,
    restore?: CustomerRestoreData
  ) {
    super(name, email, password, restore);
    this._walletBalance = restore?.walletBalance ?? Math.max(0, initialBalance);
  }

  /** Money can only leave the wallet through this protected operation. */
  debit(amount: number): void {
    if (amount < 0) throw new Error("Cannot debit a negative amount.");
    if (amount > this._walletBalance)
      throw new Error(
        `Insufficient wallet balance (have $${this._walletBalance.toFixed(2)}, need $${amount.toFixed(2)}).`
      );
    this._walletBalance -= amount;
  }

  /** Money can only enter the wallet through this protected operation. */
  credit(amount: number): void {
    if (amount < 0) throw new Error("Cannot credit a negative amount.");
    this._walletBalance += amount;
  }

  get walletBalance(): number {
    return this._walletBalance;
  }

  get orders(): ReadonlyArray<Order> {
    return this._orders;
  }

  registerOrder(order: Order): void {
    this._orders.push(order);
  }

  get role(): "customer" {
    return "customer";
  }

  describe(): string {
    return `${this.tierLabel} customer ${this._name} (${this._email})`;
  }

  /** Concrete policy — overridden by each customer subclass. */
  abstract get tierLabel(): string;
  abstract get tierBadge(): string;
  abstract get tierColor(): string;
  abstract calculateDiscountPercent(): number;
  abstract hasFreeShipping(order: Order): boolean;
}
