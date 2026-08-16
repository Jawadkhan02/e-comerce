import { Store } from "../domain/Store.js";
import { Order } from "../domain/Order.js";
import { OrderStatus } from "../domain/OrderStatus.js";

/**
 * OrderService — order lookup and lifecycle management.
 * All state changes are delegated to the Order object itself; the service
 * only decides *when* a transition is allowed for the acting user.
 */
export class OrderService {
  readonly #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  listOrders(customerId?: string): ReadonlyArray<Order> {
    const orders = this.#store.listOrders();
    if (!customerId) return orders;
    return orders.filter((o) => o.customer.id === customerId);
  }

  getOrder(orderId: string): Order {
    const order = this.#store.findOrder(orderId);
    if (!order) throw new Error("Order not found.");
    return order;
  }

  cancel(orderId: string, customerId: string, reason = "Cancelled by customer"): Order {
    const order = this.#store.findOrder(orderId);
    if (!order) throw new Error("Order not found.");
    if (order.customer.id !== customerId) throw new Error("Not your order.");
    order.cancel(reason);
    return order;
  }

  refund(orderId: string, reason = "Customer requested a refund"): Order {
    const order = this.#store.findOrder(orderId);
    if (!order) throw new Error("Order not found.");
    order.refund(reason);
    return order;
  }

  /**
   * Advance one fulfillment step (PAID → PROCESSING → SHIPPED → DELIVERED).
   * Used by the admin dashboard to simulate the fulfilment pipeline. The
   * transition rules themselves live inside Order, not here.
   */
  advance(orderId: string): Order {
    const order = this.#store.findOrder(orderId);
    if (!order) throw new Error("Order not found.");
    switch (order.status) {
      case OrderStatus.PAID:
        order.process();
        break;
      case OrderStatus.PROCESSING:
        order.ship();
        break;
      case OrderStatus.SHIPPED:
        order.deliver();
        break;
      default:
        throw new Error(`Cannot advance order from state ${order.status}.`);
    }
    return order;
  }
}
