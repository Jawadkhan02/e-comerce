import type { Product } from "../domain/Product.js";
import type { Customer } from "../domain/Customer.js";
import type { Order } from "../domain/Order.js";
import type { OrderItem } from "../domain/OrderItem.js";
import type { DeliveryMethod } from "../domain/DeliveryMethod.js";
import type { PaymentMethod } from "../domain/PaymentMethod.js";
import type { Discount } from "../domain/Discount.js";
import { OrderStatus } from "../domain/OrderStatus.js";

const money = (n: number) => Math.round(n * 100) / 100;

export function serializeProduct(product: Product) {
  return product.getInfo();
}

export function serializeCustomer(customer: Customer) {
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    tier: customer.tierLabel,
    tierBadge: customer.tierBadge,
    tierColor: customer.tierColor,
    discountPercent: customer.calculateDiscountPercent(),
    walletBalance: money(customer.walletBalance),
    ordersCount: customer.orders.length,
    description: customer.describe(),
    createdAt: customer.createdAt.toISOString(),
  };
}

export function serializeDeliveryMethod(method: DeliveryMethod) {
  return {
    id: method.id,
    name: method.name,
    type: method.getType(),
    icon: method.getIcon(),
    color: method.getColor(),
    baseRate: money(method.baseRate),
    perKgRate: money(method.perKgRate),
    days: method.estimateDeliveryDays(),
    description: method.describe(),
  };
}

export function serializePaymentMethod(method: PaymentMethod) {
  return {
    id: method.id,
    label: method.label,
    type: method.getType(),
    maskedDetail: method.getMaskedDetail(),
  };
}

export function serializeDiscount(discount: Discount) {
  return {
    code: discount.code,
    description: discount.description,
    type: discount.getType(),
    summary: discount.getSummary(),
  };
}

export function serializeOrderItem(item: OrderItem) {
  return {
    product: serializeProduct(item.product),
    quantity: item.quantity,
    unitPrice: money(item.unitPrice),
    lineTotal: money(item.getSubtotal()),
    locked: item.isLocked,
  };
}

export function serializeOrder(order: Order) {
  const breakdown = order.getBreakdown();
  return {
    id: order.id,
    shortId: order.id.slice(0, 8).toUpperCase(),
    status: order.status as OrderStatus,
    customer: serializeCustomer(order.customer),
    items: order.items.map(serializeOrderItem),
    delivery: serializeDeliveryMethod(order.deliveryMethod),
    payment: order.paymentMethod ? serializePaymentMethod(order.paymentMethod) : null,
    discounts: order.discounts.map(serializeDiscount),
    breakdown: {
      subtotal: money(breakdown.subtotal),
      shipping: money(breakdown.shipping),
      tax: money(breakdown.tax),
      customerDiscount: money(breakdown.customerDiscount),
      promoDiscount: money(breakdown.promoDiscount),
      total: money(breakdown.total),
    },
    invoice: order.invoice
      ? {
          number: order.invoice.number,
          lines: order.invoice.lines,
          issuedAt: order.invoice.issuedAt.toISOString(),
        }
      : null,
    refund: order.refundRecord
      ? {
          id: order.refundRecord.id,
          amount: money(order.refundRecord.amount),
          reason: order.refundRecord.reason,
          issuedAt: order.refundRecord.issuedAt.toISOString(),
        }
      : null,
    notes: order.notes,
    history: order.history.map((h) => ({
      status: h.status as OrderStatus,
      at: h.at.toISOString(),
    })),
    createdAt: order.createdAt.toISOString(),
  };
}
