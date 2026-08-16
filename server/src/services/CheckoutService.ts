import { Store } from "../domain/Store.js";
import { Order, type OrderBreakdown } from "../domain/Order.js";
import type { Customer } from "../domain/Customer.js";
import type { Product } from "../domain/Product.js";
import { OrderStatus } from "../domain/OrderStatus.js";

export interface CheckoutDraft {
  order: Order;
  breakdown: OrderBreakdown;
}

/**
 * CheckoutService — orchestrates the cart → draft → paid order journey.
 *
 * It talks to Product, DeliveryMethod, Discount and PaymentMethod purely
 * through their abstractions, so no `if (type === ...)` branches exist here.
 */
export class CheckoutService {
  readonly #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  /**
   * Build a draft order from the customer's cart and requested options.
   * Nothing is reserved or charged at this stage — the customer reviews
   * the breakdown before confirming.
   */
  buildDraft(
    customerId: string,
    deliveryMethodId: string,
    discountCodes: string[] = []
  ): CheckoutDraft {
    const customer = this.#requireCustomer(customerId);
    const delivery = this.#store.findDeliveryMethod(deliveryMethodId);
    if (!delivery) throw new Error("Unknown delivery method.");

    const cart = this.#store.getCartFor(customer);
    if (cart.isEmpty()) throw new Error("Your cart is empty — add products before checkout.");

    const order = new Order(customer, delivery);
    for (const line of cart.lines()) {
      order.addItem(line.product, line.quantity);
    }
    for (const code of discountCodes) {
      const discount = this.#store.findDiscount(code);
      if (!discount) throw new Error(`Unknown discount code "${code}".`);
      order.addDiscount(discount);
    }
    this.#store.registerOrder(order);
    return { order, breakdown: order.getBreakdown() };
  }

  /**
   * Confirm the draft (reserves stock, freezes lines) and charge the
   * chosen payment method through its own processPayment() implementation.
   * If payment fails, the order stays confirmed and stock stays reserved
   * for the customer to retry — or cancel (which restores stock).
   */
  confirmAndPay(
    orderId: string,
    paymentMethodId: string,
    customerId: string
  ): { order: Order; customer: Customer } {
    const customer = this.#requireCustomer(customerId);
    const order = this.#store.findOrder(orderId);
    if (!order || order.customer.id !== customer.id) {
      throw new Error("Order not found for this customer.");
    }
    const payment = this.#store.findPaymentMethod(paymentMethodId) ?? this.#store.findWalletPayment(customer, paymentMethodId);
    if (!payment) throw new Error("Unknown payment method.");

    order.confirm();
    try {
      order.pay(payment);
    } catch (error) {
      throw error;
    }
    customer.registerOrder(order);
    return { order, customer };
  }

  /** Re-quote an existing draft (used when the UI toggles options). */
  recalc(orderId: string): OrderBreakdown {
    const order = this.#store.findOrder(orderId);
    if (!order) throw new Error("Order not found.");
    return order.getBreakdown();
  }

  listProducts(): ReadonlyArray<Product> {
    return this.#store.listProducts();
  }

  #requireCustomer(customerId: string): Customer {
    const customer = this.#store.findCustomer(customerId);
    if (!customer) throw new Error("Unknown customer.");
    return customer;
  }

  static isCancellable(status: OrderStatus): boolean {
    return status === OrderStatus.CREATED || status === OrderStatus.CONFIRMED;
  }
}
