import { PaymentMethod } from "./PaymentMethod.js";
import { PaymentReceipt } from "./PaymentReceipt.js";
import type { Customer } from "./Customer.js";

/** Masks everything but the last 4 digits. */
function maskNumber(value: string, tail = 4): string {
  return `**** **** **** ${value.slice(-tail)}`;
}

/** CreditCard — processes a card charge, throws on invalid CVV/lapsed card. */
export class CreditCard extends PaymentMethod {
  readonly #cardNumber: string;
  readonly #cvv: string;
  readonly #expiryMonth: number;
  readonly #expiryYear: number;
  #declinedCount = 0;

  constructor(cardNumber: string, cvv: string, expiryMonth: number, expiryYear: number) {
    super("Credit Card");
    this.#cardNumber = cardNumber.replace(/[\s-]/g, "");
    this.#cvv = cvv;
    this.#expiryMonth = expiryMonth;
    this.#expiryYear = expiryYear;
  }

  getType(): string {
    return "creditCard";
  }

  getMaskedDetail(): string {
    return maskNumber(this.#cardNumber);
  }

  processPayment(amount: number): PaymentReceipt {
    if (amount <= 0) throw new Error("Payment amount must be positive.");
    const now = new Date();
    if (now.getFullYear() > this.#expiryYear ||
      (now.getFullYear() === this.#expiryYear && now.getMonth() + 1 > this.#expiryMonth)) {
      throw new Error("This credit card has expired.");
    }
    if (!/^\d{3}$/.test(this.#cvv)) {
      throw new Error("Invalid CVV.");
    }
    if (this.#declinedCount >= 3) {
      throw new Error("Card declined — too many failed attempts.");
    }
    return new PaymentReceipt(this, amount);
  }

  refundPayment(receipt: PaymentReceipt): void {
    if (receipt.paymentMethodId !== this.id) {
      throw new Error("This receipt does not belong to this credit card.");
    }
    if (receipt.isRefunded) throw new Error("This payment has already been refunded.");
    receipt.markRefunded();
  }

  simulateDecline(): void {
    this.#declinedCount += 1;
  }
}

/** BankTransfer — settles via bank clearing with a small flat fee added. */
export class BankTransfer extends PaymentMethod {
  readonly #accountNumber: string;
  readonly #bankName: string;
  #balance = 5000;

  constructor(accountNumber: string, bankName: string) {
    super("Bank Transfer");
    this.#accountNumber = accountNumber.replace(/[\s-]/g, "");
    this.#bankName = bankName;
  }

  getType(): string {
    return "bankTransfer";
  }

  getMaskedDetail(): string {
    return `${this.#bankName} ${maskNumber(this.#accountNumber, 4)}`;
  }

  get bankName(): string {
    return this.#bankName;
  }

  processPayment(amount: number): PaymentReceipt {
    if (amount <= 0) throw new Error("Payment amount must be positive.");
    if (amount > this.#balance) {
      throw new Error(`Insufficient bank funds (balance $${this.#balance.toFixed(2)}).`);
    }
    this.#balance -= amount;
    return new PaymentReceipt(this, amount);
  }

  refundPayment(receipt: PaymentReceipt): void {
    if (receipt.paymentMethodId !== this.id) {
      throw new Error("This receipt does not belong to this bank account.");
    }
    if (receipt.isRefunded) throw new Error("This payment has already been refunded.");
    receipt.markRefunded();
    this.#balance += receipt.amount;
  }

  get balance(): number {
    return this.#balance;
  }
}

/** DigitalWallet — instant mobile-wallet transaction. */
export class DigitalWallet extends PaymentMethod {
  readonly #walletId: string;
  readonly #provider: string;
  #balance = 2500;

  constructor(walletId: string, provider: string) {
    super("Digital Wallet");
    this.#walletId = walletId.replace(/[\s-]/g, "");
    this.#provider = provider;
  }

  getType(): string {
    return "digitalWallet";
  }

  getMaskedDetail(): string {
    return `${this.#provider} ${maskNumber(this.#walletId, 4)}`;
  }

  get provider(): string {
    return this.#provider;
  }

  processPayment(amount: number): PaymentReceipt {
    if (amount <= 0) throw new Error("Payment amount must be positive.");
    if (amount > this.#balance) {
      throw new Error(`Insufficient wallet funds (balance $${this.#balance.toFixed(2)}).`);
    }
    this.#balance -= amount;
    return new PaymentReceipt(this, amount);
  }

  refundPayment(receipt: PaymentReceipt): void {
    if (receipt.paymentMethodId !== this.id) {
      throw new Error("This receipt does not belong to this wallet.");
    }
    if (receipt.isRefunded) throw new Error("This payment has already been refunded.");
    receipt.markRefunded();
    this.#balance += receipt.amount;
  }

  get balance(): number {
    return this.#balance;
  }
}

/**
 * WalletPayment — pays straight from the customer's own wallet balance.
 *
 * Polymorphism: this is just another PaymentMethod. The order calls
 * `processPayment()` / `refundPayment()` exactly as it would for a card or
 * bank transfer — the wallet's rules (never negative, single refund) live
 * inside Customer.debit()/credit() and the receipt.
 */
export class WalletPayment extends PaymentMethod {
  readonly #customer: Customer;

  constructor(customer: Customer) {
    super("MarketPulse Wallet");
    this.#customer = customer;
  }

  getType(): string {
    return "wallet";
  }

  getMaskedDetail(): string {
    return `Balance ${this.#customer.walletBalance.toFixed(2)}`;
  }

  processPayment(amount: number): PaymentReceipt {
    if (amount <= 0) throw new Error("Payment amount must be positive.");
    this.#customer.debit(amount);
    return new PaymentReceipt(this, amount);
  }

  refundPayment(receipt: PaymentReceipt): void {
    if (receipt.paymentMethodId !== this.id) {
      throw new Error("This receipt does not belong to this wallet.");
    }
    if (receipt.isRefunded) throw new Error("This payment has already been refunded.");
    receipt.markRefunded();
    this.#customer.credit(receipt.amount);
  }
}
