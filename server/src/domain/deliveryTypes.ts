import { DeliveryMethod } from "./DeliveryMethod.js";

/** Standard: $5 base + $0.50/kg — 5 business days. */
export class StandardDelivery extends DeliveryMethod {
  constructor() {
    super("Standard Delivery", 5, 0.5, 5);
  }
  getType(): string {
    return "standard";
  }
  getIcon(): string {
    return "🚚";
  }
  getColor(): string {
    return "sky";
  }
}

/** Express: $15 base + $1.20/kg — 2 business days. */
export class ExpressDelivery extends DeliveryMethod {
  constructor() {
    super("Express Delivery", 15, 1.2, 2);
  }
  getType(): string {
    return "express";
  }
  getIcon(): string {
    return "⚡";
  }
  getColor(): string {
    return "amber";
  }
}

/** SameDay: $30 base + $2.50/kg — delivered today. */
export class SameDayDelivery extends DeliveryMethod {
  constructor() {
    super("Same-Day Delivery", 30, 2.5, 0);
  }
  getType(): string {
    return "sameDay";
  }
  getIcon(): string {
    return "🚀";
  }
  getColor(): string {
    return "rose";
  }
}
