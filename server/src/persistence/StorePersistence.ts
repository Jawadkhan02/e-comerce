import type { Pool } from "pg";
import { SCHEMA } from "./pg.js";
import { Store } from "../domain/Store.js";
import { Admin } from "../domain/User.js";
import { RegularCustomer, PremiumCustomer, BusinessCustomer } from "../domain/customerTypes.js";
import { PhysicalProduct, DigitalProduct, SubscriptionProduct } from "../domain/productTypes.js";
import { StandardDelivery, ExpressDelivery, SameDayDelivery } from "../domain/deliveryTypes.js";
import { PercentageDiscount, FixedAmountDiscount, BuyOneGetOneDiscount, SeasonalDiscount } from "../domain/discountTypes.js";
import { CreditCard, BankTransfer, DigitalWallet } from "../domain/paymentTypes.js";
import { Order, type OrderRestoreData } from "../domain/Order.js";
import { OrderItem } from "../domain/OrderItem.js";
import { PaymentReceipt } from "../domain/PaymentReceipt.js";
import { Invoice } from "../domain/Invoice.js";
import { Refund } from "../domain/Refund.js";
import type { Discount } from "../domain/Discount.js";

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * StorePersistence — full-snapshot save / hydrate against PostgreSQL.
 *
 * Delivery methods and payment methods are deliberately NOT persisted: they
 * are stateless catalogue entries (and payment methods hold card numbers), so
 * they are re-seeded on every boot and orders reference them by type.
 * Discounts, products, users, orders and carts are persisted.
 */
export class StorePersistence {
  constructor(readonly pool: Pool) {}

  async init(): Promise<void> {
    await this.pool.query(SCHEMA);
  }

  /** Whether the DB already holds seed data (users = the source of truth). */
  async hasData(): Promise<boolean> {
    const { rows } = await this.pool.query("SELECT COUNT(*)::int AS count FROM users");
    return rows[0].count > 0;
  }

  // --------------------------------------------------------------- writing
  async save(store: Store): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM cart_lines");
      await client.query("DELETE FROM order_discounts");
      await client.query("DELETE FROM order_items");
      await client.query("DELETE FROM orders");
      await client.query("DELETE FROM discounts");
      await client.query("DELETE FROM products");
      await client.query("DELETE FROM users");

      for (const p of store.listProducts()) {
        await client.query(
          `INSERT INTO products (id, type, name, description, base_price, category, image, emoji, payload)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [p.id, p.getType(), p.name, p.description, round(p.basePrice), p.category, p.image, p.emoji, JSON.stringify(p.describeProduct())]
        );
      }

      for (const c of store.listCustomers()) {
        await client.query(
          `INSERT INTO users (id, kind, name, email, password_hash, tier, wallet_balance, created_at)
           VALUES ($1,'customer',$2,$3,$4,$5,$6,$7)`,
          [c.id, c.name, c.email, c.passwordHash, c.tierLabel, round(c.walletBalance), c.createdAt]
        );
      }
      for (const a of store.listAdmins()) {
        await client.query(
          `INSERT INTO users (id, kind, name, email, password_hash, tier, wallet_balance, created_at)
           VALUES ($1,'admin',$2,$3,$4,NULL,NULL,$5)`,
          [a.id, a.name, a.email, a.passwordHash, a.createdAt]
        );
      }

      for (const d of store.listDiscounts()) {
        await client.query(
          `INSERT INTO discounts (code, type, payload) VALUES ($1,$2,$3)`,
          [d.code, d.getType(), JSON.stringify(this.#discountPayload(d))]
        );
      }

      for (const o of store.listOrders()) {
        const receipt = o.paymentReceipt;
        await client.query(
          `INSERT INTO orders (
             id, customer_id, delivery_method_type, status, notes, created_at, history,
             payment_receipt_id, payment_method_type, payment_amount, payment_created_at,
             payment_refunded, invoice, refund
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [
            o.id,
            o.customer.id,
            o.deliveryMethod.getType(),
            o.status,
            o.notes,
            o.createdAt,
            JSON.stringify(o.history.map((h) => ({ status: h.status, at: h.at.toISOString() }))),
            receipt ? receipt.id : null,
            o.paymentMethod ? o.paymentMethod.getType() : null,
            receipt ? round(receipt.amount) : null,
            receipt ? receipt.createdAt : null,
            receipt ? receipt.isRefunded : false,
            o.invoice
              ? JSON.stringify({
                  number: o.invoice.number,
                  orderId: o.invoice.orderId,
                  lines: o.invoice.lines,
                  subtotal: round(o.invoice.subtotal),
                  shipping: round(o.invoice.shipping),
                  tax: round(o.invoice.tax),
                  customerDiscount: round(o.invoice.customerDiscount),
                  promoDiscount: round(o.invoice.promoDiscount),
                  total: round(o.invoice.total),
                  issuedAt: o.invoice.issuedAt.toISOString(),
                })
              : null,
            o.refundRecord
              ? JSON.stringify({
                  id: o.refundRecord.id,
                  orderId: o.refundRecord.orderId,
                  amount: round(o.refundRecord.amount),
                  reason: o.refundRecord.reason,
                  issuedAt: o.refundRecord.issuedAt.toISOString(),
                  processed: o.refundRecord.isProcessed,
                })
              : null,
          ]
        );
        for (const item of o.items) {
          await client.query(
            `INSERT INTO order_items (order_id, product_id, quantity, unit_price, locked)
             VALUES ($1,$2,$3,$4,$5)`,
            [o.id, item.product.id, item.quantity, round(item.unitPrice), item.isLocked]
          );
        }
        for (const disc of o.discounts) {
          await client.query(
            `INSERT INTO order_discounts (order_id, discount_code) VALUES ($1,$2)`,
            [o.id, disc.code]
          );
        }
      }

      for (const c of store.listCustomers()) {
        const cart = store.getCartFor(c);
        for (const line of cart.lines()) {
          await client.query(
            `INSERT INTO cart_lines (customer_id, product_id, quantity) VALUES ($1,$2,$3)`,
            [c.id, line.product.id, line.quantity]
          );
        }
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // -------------------------------------------------------------- hydration
  async hydrate(store: Store): Promise<void> {
    const [productRows, userRows, discountRows, orderRows, itemRows, discountLinkRows, cartRows] =
      await Promise.all([
        this.pool.query("SELECT * FROM products ORDER BY name"),
        this.pool.query("SELECT * FROM users ORDER BY created_at"),
        this.pool.query("SELECT * FROM discounts ORDER BY code"),
        this.pool.query("SELECT * FROM orders ORDER BY created_at"),
        this.pool.query("SELECT * FROM order_items"),
        this.pool.query("SELECT * FROM order_discounts"),
        this.pool.query("SELECT * FROM cart_lines"),
      ]);

    for (const row of productRows.rows) {
      const payload = row.payload as Record<string, unknown>;
      const base = [row.name, row.description, Number(row.base_price), row.category, row.image, row.emoji] as const;
      switch (row.type) {
        case "physical":
          store.registerProduct(
            new PhysicalProduct(...base, Number(payload.stock), Number(payload.weightKg), String(payload.dimensions), row.id)
          );
          break;
        case "digital":
          store.registerProduct(new DigitalProduct(...base, String(payload.downloadLink), row.id));
          break;
        case "subscription":
          store.registerProduct(
            new SubscriptionProduct(
              ...base,
              payload.billingCycle as "monthly" | "yearly",
              payload.autoRenew === true || payload.autoRenew === "yes",
              row.id
            )
          );
          break;
      }
    }

    for (const row of userRows.rows) {
      const base = { id: row.id, name: row.name, email: row.email, passwordHash: row.password_hash, createdAt: row.created_at };
      if (row.kind === "admin") {
        store.registerAdmin(new Admin(row.name, row.email, "", base));
        continue;
      }
      const balance = Number(row.wallet_balance);
      const restore = { ...base, walletBalance: balance };
      switch (row.tier) {
        case "Premium":
          store.registerCustomer(new PremiumCustomer(row.name, row.email, "", balance, restore));
          break;
        case "Business":
          store.registerCustomer(new BusinessCustomer(row.name, row.email, "", balance, restore));
          break;
        default:
          store.registerCustomer(new RegularCustomer(row.name, row.email, "", balance, restore));
      }
    }

    for (const row of discountRows.rows) {
      const payload = row.payload as Record<string, unknown>;
      let discount: Discount;
      switch (row.type) {
        case "percentage":
          discount = new PercentageDiscount(row.code, Number(payload.percent));
          break;
        case "fixed":
          discount = new FixedAmountDiscount(row.code, Number(payload.amount), Number(payload.minSubtotal ?? 0));
          break;
        case "bogo":
          discount = new BuyOneGetOneDiscount(String(payload.productId), String(payload.productName), Number(payload.unitPrice));
          break;
        case "seasonal":
          discount = new SeasonalDiscount(row.code, Number(payload.percent), new Date(String(payload.startsOn)), new Date(String(payload.endsOn)));
          break;
        default:
          continue;
      }
      store.addDiscount(discount);
    }

    // Delivery + payment methods are re-seeded (stateless / hold card data).
    store.addDeliveryMethod(new StandardDelivery());
    store.addDeliveryMethod(new ExpressDelivery());
    store.addDeliveryMethod(new SameDayDelivery());
    store.addPaymentMethod(new CreditCard("4242 4242 4242 4242", "123", 12, 2029));
    store.addPaymentMethod(new BankTransfer("0001-2345-6789", "First National"));
    store.addPaymentMethod(new DigitalWallet("9876-5432-1098", "PayPal"));

    const itemsByOrder = groupBy(itemRows.rows, (r) => r.order_id);
    const linksByOrder = groupBy(discountLinkRows.rows, (r) => r.order_id);

    for (const row of orderRows.rows) {
      const customer = store.findCustomer(row.customer_id);
      if (!customer) continue;
      const delivery =
        store.listDeliveryMethods().find((d) => d.getType() === row.delivery_method_type) ??
        store.listDeliveryMethods()[0];
      const items = (itemsByOrder.get(row.id) ?? []).flatMap((r) => {
        const product = store.findProduct(r.product_id);
        if (!product) return [];
        return [new OrderItem(product, r.quantity, Number(r.unit_price), { locked: r.locked })];
      });
      const discounts = (linksByOrder.get(row.id) ?? [])
        .map((r) => store.findDiscount(r.discount_code))
        .filter((d): d is Discount => Boolean(d));

      let paymentMethod: OrderRestoreData["paymentMethod"] = null;
      if (row.payment_method_type) {
        paymentMethod =
          row.payment_method_type === "wallet"
            ? store.getWalletPayment(customer)
            : store.listPaymentMethods().find((m) => m.getType() === row.payment_method_type) ?? null;
      }
      const paymentReceipt =
        row.payment_receipt_id && paymentMethod
          ? PaymentReceipt.restore({
              id: row.payment_receipt_id,
              paymentMethodId: paymentMethod.id,
              amount: Number(row.payment_amount),
              createdAt: row.payment_created_at,
              refunded: row.payment_refunded,
            })
          : null;
      const invoice = row.invoice
        ? Invoice.restore({ ...(row.invoice as object), issuedAt: new Date((row.invoice as { issuedAt: string }).issuedAt) } as Parameters<typeof Invoice.restore>[0])
        : null;
      const refund = row.refund
        ? Refund.restore({ ...(row.refund as object), issuedAt: new Date((row.refund as { issuedAt: string }).issuedAt) } as Parameters<typeof Refund.restore>[0])
        : null;

      const order = new Order(customer, delivery, {
        id: row.id,
        createdAt: row.created_at,
        status: row.status,
        notes: row.notes,
        history: (row.history as Array<{ status: string; at: string }>).map((h) => ({
          status: h.status as never,
          at: new Date(h.at),
        })),
        items,
        deliveryMethod: delivery,
        paymentMethod,
        paymentReceipt,
        invoice,
        refund,
        discounts,
      });
      store.registerOrder(order);
      customer.registerOrder(order);
    }

    for (const row of cartRows.rows) {
      const customer = store.findCustomer(row.customer_id);
      const product = store.findProduct(row.product_id);
      if (customer && product) store.getCartFor(customer).restoreLine(product, row.quantity);
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  #discountPayload(discount: Discount): Record<string, string | number> {
    if (discount instanceof PercentageDiscount) return { percent: discount.percent };
    if (discount instanceof FixedAmountDiscount) {
      return { amount: discount.amount, minSubtotal: discount.minSubtotal };
    }
    if (discount instanceof BuyOneGetOneDiscount) {
      return { productId: discount.productId, productName: discount.productName, unitPrice: discount.unitPrice };
    }
    if (discount instanceof SeasonalDiscount) {
      return {
        percent: discount.percent,
        startsOn: discount.startsOn.toISOString(),
        endsOn: discount.endsOn.toISOString(),
      };
    }
    return {};
  }
}

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const list = map.get(k);
    if (list) list.push(row);
    else map.set(k, [row]);
  }
  return map;
}
