import { Store } from "../domain/Store.js";
import { Order } from "../domain/Order.js";
import type { Customer } from "../domain/Customer.js";
import type { Product } from "../domain/Product.js";
import { PhysicalProduct, DigitalProduct, SubscriptionProduct, type BillingCycle } from "../domain/productTypes.js";
import type { ProductCategory } from "../domain/Product.js";
/**
 * AdminService — catalogue + inventory + order management for administrators.
 * Stock mutation is delegated to the product's own `restock()`/`deductStock()`
 * methods, preserving the no-negative-stock invariant.
 */
export class AdminService {
  readonly #store: Store;

  constructor(store: Store) {
    this.#store = store;
  }

  addPhysicalProduct(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    stock: number,
    weightKg: number,
    dimensions: string
  ): Product {
    const product = new PhysicalProduct(name, description, basePrice, category, image, emoji, stock, weightKg, dimensions);
    this.#store.registerProduct(product);
    return product;
  }

  addDigitalProduct(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    downloadLink: string
  ): Product {
    const product = new DigitalProduct(name, description, basePrice, category, image, emoji, downloadLink);
    this.#store.registerProduct(product);
    return product;
  }

  addSubscriptionProduct(
    name: string,
    description: string,
    basePrice: number,
    category: ProductCategory,
    image: string,
    emoji: string,
    billingCycle: BillingCycle,
    autoRenew = true
  ): Product {
    const product = new SubscriptionProduct(name, description, basePrice, category, image, emoji, billingCycle, autoRenew);
    this.#store.registerProduct(product);
    return product;
  }

  restock(productId: string, quantity: number): Product {
    const product = this.#store.findProduct(productId);
    if (!product) throw new Error("Product not found.");
    if (product.getStock() === null) {
      throw new Error("Only physical products hold stock.");
    }
    product.restock(quantity);
    return product;
  }

  listProducts(): ReadonlyArray<Product> {
    return this.#store.listProducts();
  }

  listOrders(): ReadonlyArray<Order> {
    return this.#store.listOrders();
  }

  listCustomers(): ReadonlyArray<Customer> {
    return this.#store.listCustomers();
  }

  topUpWallet(customerId: string, amount: number): Customer {
    const customer = this.#store.findCustomer(customerId);
    if (!customer) throw new Error("Customer not found.");
    if (amount <= 0) throw new Error("Top-up amount must be positive.");
    customer.credit(amount);
    return customer;
  }
}
