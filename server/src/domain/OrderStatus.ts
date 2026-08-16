/**
 * Order lifecycle. Transitions are validated inside Order so that
 * illegal moves (DELIVERED → CANCELLED, etc.) throw before any state changes.
 */
export enum OrderStatus {
  CREATED = "CREATED",
  CONFIRMED = "CONFIRMED",
  PAID = "PAID",
  PROCESSING = "PROCESSING",
  SHIPPED = "SHIPPED",
  DELIVERED = "DELIVERED",
  CANCELLED = "CANCELLED",
  REFUNDED = "REFUNDED",
}

export const STATUS_FLOW: ReadonlyArray<OrderStatus> = [
  OrderStatus.CREATED,
  OrderStatus.CONFIRMED,
  OrderStatus.PAID,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

/** Terminal states that permanently leave the happy path. */
export const isTerminalState = (status: OrderStatus): boolean =>
  status === OrderStatus.CANCELLED ||
  status === OrderStatus.REFUNDED ||
  status === OrderStatus.DELIVERED;
