import { Customer } from "./Customer.js";
import type { Order } from "./Order.js";

/**
 * RegularCustomer — no perks.
 * Inheritance + Polymorphism: inherits shared behavior from Customer/User,
 * overrides the discount + shipping policies.
 */
export class RegularCustomer extends Customer {
  get tierLabel(): string {
    return "Regular";
  }
  get tierBadge(): string {
    return "REG";
  }
  get tierColor(): string {
    return "slate";
  }
  calculateDiscountPercent(): number {
    return 0;
  }
  hasFreeShipping(): boolean {
    return false;
  }
}

/**
 * PremiumCustomer — 10% off everything, always free shipping.
 */
export class PremiumCustomer extends Customer {
  get tierLabel(): string {
    return "Premium";
  }
  get tierBadge(): string {
    return "PREMIUM";
  }
  get tierColor(): string {
    return "amber";
  }
  calculateDiscountPercent(): number {
    return 10;
  }
  hasFreeShipping(): boolean {
    return true;
  }
}

/**
 * BusinessCustomer — 15% off, free shipping on large orders.
 */
export class BusinessCustomer extends Customer {
  private static readonly FREE_SHIPPING_THRESHOLD = 200;

  get tierLabel(): string {
    return "Business";
  }
  get tierBadge(): string {
    return "BIZ";
  }
  get tierColor(): string {
    return "violet";
  }
  calculateDiscountPercent(): number {
    return 15;
  }
  hasFreeShipping(order: Order): boolean {
    return order.calculateSubtotal() >= BusinessCustomer.FREE_SHIPPING_THRESHOLD;
  }
}
