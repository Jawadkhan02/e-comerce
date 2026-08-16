import type { PaymentReceipt } from "./PaymentReceipt.js";

/**
 * Abstract PaymentMethod.
 *
 * Abstraction: every payment channel knows how to `processPayment()` and
 * `refundPayment()`, but the mechanics differ completely per provider.
 *
 * Polymorphism: CheckoutService calls `paymentMethod.processPayment(amount)`
 * without ever asking which concrete payment method it holds.
 */
export abstract class PaymentMethod {
  protected readonly _id: string;
  protected readonly _label: string;

  constructor(label: string) {
    this._id = crypto.randomUUID();
    this._label = label;
  }

  get id(): string {
    return this._id;
  }
  get label(): string {
    return this._label;
  }

  abstract getType(): string;
  abstract getMaskedDetail(): string;

  /** Execute a charge. Returns an immutable receipt to allow refunds. */
  abstract processPayment(amount: number): PaymentReceipt;

  /**
   * Reverse a charge. Subclasses validate they own the receipt and that it
   * hasn't already been refunded.
   */
  abstract refundPayment(receipt: PaymentReceipt): void;
}
