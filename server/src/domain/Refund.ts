import type { Product } from "./Product.js";

export interface RefundRestoreData {
  id: string;
  orderId: string;
  amount: number;
  reason: string;
  issuedAt: Date;
  processed: boolean;
}

/**
 * Refund — a snapshot of a money-return transaction against an order.
 * Encapsulation: the refunded amount is set once at construction and the
 * status can only move forward via `markProcessed()`.
 */
export class Refund {
  readonly #id: string;
  readonly #orderId: string;
  readonly #amount: number;
  readonly #reason: string;
  readonly #issuedAt: Date;
  #processed = false;

  constructor(orderId: string, amount: number, reason: string);
  constructor(restore: RefundRestoreData);
  constructor(a: string | RefundRestoreData, amount?: number, reason?: string) {
    if (typeof a === "string") {
      this.#id = crypto.randomUUID();
      this.#orderId = a;
      this.#amount = amount ?? 0;
      this.#reason = reason ?? "";
      this.#issuedAt = new Date();
      return;
    }
    this.#id = a.id;
    this.#orderId = a.orderId;
    this.#amount = a.amount;
    this.#reason = a.reason;
    this.#issuedAt = a.issuedAt;
    this.#processed = a.processed;
  }

  get id(): string {
    return this.#id;
  }
  get orderId(): string {
    return this.#orderId;
  }
  get amount(): number {
    return this.#amount;
  }
  get reason(): string {
    return this.#reason;
  }
  get issuedAt(): Date {
    return this.#issuedAt;
  }
  get isProcessed(): boolean {
    return this.#processed;
  }

  markProcessed(): void {
    if (this.#processed) throw new Error("This refund has already been processed.");
    this.#processed = true;
  }

  /** Rebuild a refund from persisted data (hydration path). */
  static restore(data: RefundRestoreData): Refund {
    return new Refund(data);
  }
}
