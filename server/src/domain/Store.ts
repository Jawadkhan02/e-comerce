import { Customer } from "./Customer.js";
import type { Product } from "./Product.js";
import type { PaymentMethod } from "./PaymentMethod.js";
import type { DeliveryMethod } from "./DeliveryMethod.js";
import type { Discount } from "./Discount.js";
import { Order } from "./Order.js";
import { ShoppingCart } from "./ShoppingCart.js";
import { Admin } from "./User.js";
import { WalletPayment } from "./paymentTypes.js";

/**
 * Store — the central registry of everything on the platform.
 *
 * AGGREGATION: the store *manages* products, but every product also exists
 * independently. Removing a product from the store does not destroy the
 * product object — the same product instance can live on elsewhere (in
 * invoices, logs, etc.). Contrast with Order/OrderItem (composition).
 */
export class Store {
  readonly #products: Product[] = [];
  readonly #customers: Customer[] = [];
  readonly #admins: Admin[] = [];
  readonly #orders: Order[] = [];
  readonly #paymentMethods: PaymentMethod[] = [];
  readonly #deliveryMethods: DeliveryMethod[] = [];
  readonly #discounts: Discount[] = [];
  readonly #carts: Map<string, ShoppingCart> = new Map();
  readonly #walletPayments: Map<string, WalletPayment> = new Map();

  // ------------------------------------------------------------- products
  addProduct(product: Product): void {
    this.#products.push(product);
  }

  registerProduct(product: Product): void {
    this.#products.push(product);
  }

  listProducts(): ReadonlyArray<Product> {
    return [...this.#products];
  }

  findProduct(id: string): Product | undefined {
    return this.#products.find((p) => p.id === id);
  }

  removeProduct(id: string): Product | undefined {
    const idx = this.#products.findIndex((p) => p.id === id);
    if (idx === -1) return undefined;
    // Product object itself is untouched — it lives on independently.
    const [removed] = this.#products.splice(idx, 1);
    return removed;
  }

  // ------------------------------------------------------------ customers
  registerCustomer(customer: Customer): void {
    this.#customers.push(customer);
  }

  listCustomers(): ReadonlyArray<Customer> {
    return [...this.#customers];
  }

  findCustomer(id: string): Customer | undefined {
    return this.#customers.find((c) => c.id === id);
  }

  findCustomerByEmail(email: string): Customer | undefined {
    const normalized = email.toLowerCase();
    return this.#customers.find((c) => c.email === normalized);
  }

  registerAdmin(admin: Admin): void {
    this.#admins.push(admin);
  }

  listAdmins(): ReadonlyArray<Admin> {
    return [...this.#admins];
  }

  findAdmin(id: string): Admin | undefined {
    return this.#admins.find((a) => a.id === id);
  }

  findAdminByEmail(email: string): Admin | undefined {
    const normalized = email.toLowerCase();
    return this.#admins.find((a) => a.email === normalized);
  }

  // --------------------------------------------------------------- orders
  registerOrder(order: Order): void {
    this.#orders.push(order);
  }

  listOrders(): ReadonlyArray<Order> {
    return [...this.#orders];
  }

  findOrder(id: string): Order | undefined {
    return this.#orders.find((o) => o.id === id);
  }

  // ----------------------------------------------------------- cart (1:1)
  getCartFor(customer: Customer): ShoppingCart {
    let cart = this.#carts.get(customer.id);
    if (!cart) {
      cart = new ShoppingCart(customer);
      this.#carts.set(customer.id, cart);
    }
    return cart;
  }

  // ------------------------------------------------------- payment methods
  addPaymentMethod(method: PaymentMethod): void {
    this.#paymentMethods.push(method);
  }

  listPaymentMethods(): ReadonlyArray<PaymentMethod> {
    return [...this.#paymentMethods];
  }

  findPaymentMethod(id: string): PaymentMethod | undefined {
    return this.#paymentMethods.find((m) => m.id === id);
  }

  /**
   * Each customer gets exactly one WalletPayment, lazily created. It is kept
   * out of `#paymentMethods` so it only appears for the owning customer.
   */
  getWalletPayment(customer: Customer): WalletPayment {
    let wallet = this.#walletPayments.get(customer.id);
    if (!wallet) {
      wallet = new WalletPayment(customer);
      this.#walletPayments.set(customer.id, wallet);
    }
    return wallet;
  }

  findWalletPayment(customer: Customer, id: string): PaymentMethod | undefined {
    const wallet = this.#walletPayments.get(customer.id);
    if (wallet && wallet.id === id) return wallet;
    return undefined;
  }

  // ------------------------------------------------------ delivery methods
  addDeliveryMethod(method: DeliveryMethod): void {
    this.#deliveryMethods.push(method);
  }

  listDeliveryMethods(): ReadonlyArray<DeliveryMethod> {
    return [...this.#deliveryMethods];
  }

  findDeliveryMethod(id: string): DeliveryMethod | undefined {
    return this.#deliveryMethods.find((m) => m.id === id);
  }

  // ------------------------------------------------------------- discounts
  addDiscount(discount: Discount): void {
    this.#discounts.push(discount);
  }

  listDiscounts(): ReadonlyArray<Discount> {
    return [...this.#discounts];
  }

  findDiscount(code: string): Discount | undefined {
    const normalized = code.toUpperCase();
    return this.#discounts.find((d) => d.code === normalized);
  }
}
