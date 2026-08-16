import { PaymentMethod } from "./PaymentMethod.js";

export interface PaymentReceiptRestoreData {
  id: string;
  paymentMethodId: string;
  amount: number;
  createdAt: Date;
  refunded: boolean;
}

/**
 * Immutable proof of a successful transaction. Handed back by
 * `processPayment()` and used by `refundPayment()` so a payment can
 * only ever be refunded once.
 */
export class PaymentReceipt {
  readonly id: string;
  readonly paymentMethodId: string;
  readonly amount: number;
  readonly createdAt: Date;
  #refunded = false;

  constructor(paymentMethod: PaymentMethod, amount: number);
  constructor(restore: PaymentReceiptRestoreData);
  constructor(a: PaymentMethod | PaymentReceiptRestoreData, amount?: number) {
    if (a instanceof PaymentMethod) {
      this.id = crypto.randomUUID();
      this.paymentMethodId = a.id;
      this.amount = amount ?? 0;
      this.createdAt = new Date();
      return;
    }
    this.id = a.id;
    this.paymentMethodId = a.paymentMethodId;
    this.amount = a.amount;
    this.createdAt = a.createdAt;
    this.#refunded = a.refunded;
  }

  get isRefunded(): boolean {
    return this.#refunded;
  }

  markRefunded(): void {
    if (this.#refunded) throw new Error("This payment has already been refunded.");
    this.#refunded = true;
  }

  /** Rebuild a receipt from persisted data (hydration path). */
  static restore(data: PaymentReceiptRestoreData): PaymentReceipt {
    return new PaymentReceipt(data);
  }
}
