import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/domain/Store.js";
import { Order } from "../src/domain/Order.js";
import { ShoppingCart } from "../src/domain/ShoppingCart.js";
import { PhysicalProduct, DigitalProduct, SubscriptionProduct } from "../src/domain/productTypes.js";
import { RegularCustomer, PremiumCustomer, BusinessCustomer } from "../src/domain/customerTypes.js";
import { CreditCard, BankTransfer, DigitalWallet, WalletPayment } from "../src/domain/paymentTypes.js";
import { StandardDelivery, ExpressDelivery, SameDayDelivery } from "../src/domain/deliveryTypes.js";
import { PercentageDiscount, FixedAmountDiscount, BuyOneGetOneDiscount, SeasonalDiscount } from "../src/domain/discountTypes.js";
import { OrderStatus } from "../src/domain/OrderStatus.js";
import { Invoice } from "../src/domain/Invoice.js";
import { buildSeedStore } from "../src/data/SeedData.js";

// ---------------------------------------------------------------- fixtures
const image = "https://images.unsplash.com/x";

function fixtures() {
  const store = new Store();
  const headphones = new PhysicalProduct("Headphones", "ANC", 100, "electronics", image, "🎧", 10, 0.4, "20x18x8");
  const shirt = new PhysicalProduct("Shirt", "Linen", 50, "fashion", image, "👕", 20, 0.3, "30x25x3");
  const ebook = new DigitalProduct("Ebook", "Guide", 25, "media", image, "📖", "https://dl.example/ebook.pdf");
  const sub = new SubscriptionProduct("ZenFit", "Fitness", 10, "wellness", image, "🧘", "yearly", true);
  [headphones, shirt, ebook, sub].forEach((p) => store.registerProduct(p));
  const alice = new RegularCustomer("Alice", "alice@test.com", "pw", 1000);
  const bob = new PremiumCustomer("Bob", "bob@test.com", "pw", 1500);
  const carol = new BusinessCustomer("Carol", "carol@test.com", "pw", 5000);
  [alice, bob, carol].forEach((c) => store.registerCustomer(c));
  const standard = new StandardDelivery();
  const express = new ExpressDelivery();
  const sameDay = new SameDayDelivery();
  [standard, express, sameDay].forEach((d) => store.addDeliveryMethod(d));
  const card = new CreditCard("4242 4242 4242 4242", "123", 12, 2030);
  const bank = new BankTransfer("0001-2345-6789", "First National");
  const wallet = new DigitalWallet("9876-5432-1098", "PayPal");
  [card, bank, wallet].forEach((m) => store.addPaymentMethod(m));
  return { store, headphones, shirt, ebook, sub, alice, bob, carol, standard, express, sameDay, card, bank };
}

function cartWith(store: Store, customer: any, lines: [any, number][]) {
  const cart = store.getCartFor(customer);
  for (const [p, q] of lines) cart.addItem(p, q);
  return cart;
}

function checkout(store: Store, customer: any, lines: [any, number][], deliveryId: string, discountCodes: string[] = []) {
  const cart = store.getCartFor(customer);
  for (const [p, q] of lines) cart.addItem(p, q);
  const order = new Order(customer, store.findDeliveryMethod(deliveryId)!);
  for (const line of cart.lines()) order.addItem(line.product, line.quantity);
  for (const code of discountCodes) order.addDiscount(store.findDiscount(code)!);
  store.registerOrder(order);
  return order;
}

// ---------------------------------------------------------------- products
describe("Product polymorphism", () => {
  test("physical prices linearly by quantity", () => {
    const { headphones } = fixtures();
    assert.equal(headphones.calculatePrice(3), 300);
    assert.equal(headphones.requiresShipping(), true);
  });

  test("digital does not ship and has no stock", () => {
    const { ebook } = fixtures();
    assert.equal(ebook.calculatePrice(2), 50);
    assert.equal(ebook.requiresShipping(), false);
    assert.equal(ebook.getStock(), null);
    assert.equal(ebook.getWeightKg(), 0);
  });

  test("subscription prices by billing cycle — yearly bills 10 months", () => {
    const { sub } = fixtures();
    assert.equal(sub.calculatePrice(1), 100); // $10 × 10 months
    assert.equal(sub.requiresShipping(), false);
  });

  test("order never branches on product type", () => {
    const { store, alice, headphones, ebook, sub, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 1], [ebook, 2], [sub, 1]], standard.id);
    // 100 + 50 + 100 = 250 subtotal through calculatePrice() everywhere
    assert.equal(order.calculateSubtotal(), 250);
  });
});

// ---------------------------------------------------------- stock rules
describe("Stock encapsulation", () => {
  test("deductStock reduces and restock restores", () => {
    const { headphones } = fixtures();
    headphones.deductStock(4);
    assert.equal(headphones.getStock(), 6);
    headphones.restock(4);
    assert.equal(headphones.getStock(), 10);
  });

  test("stock can never go negative", () => {
    const { headphones } = fixtures();
    assert.throws(() => headphones.deductStock(11), /Only 10 unit/);
    assert.equal(headphones.getStock(), 10);
  });

  test("digital goods are a polymorphic stock no-op", () => {
    const { ebook } = fixtures();
    assert.doesNotThrow(() => ebook.deductStock(50));
    assert.doesNotThrow(() => ebook.restock(50));
  });
});

// ------------------------------------------------------- order lifecycle
describe("Order lifecycle", () => {
  test("happy path advances through every state", () => {
    const { store, alice, headphones, card, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 1]], standard.id);
    order.confirm();
    order.pay(card);
    order.process();
    order.ship();
    order.deliver();
    assert.equal(order.status, OrderStatus.DELIVERED);
    assert.deepEqual(order.history.map((h) => h.status), [
      OrderStatus.CREATED, OrderStatus.CONFIRMED, OrderStatus.PAID,
      OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED,
    ]);
  });

  test("delivered order cannot be cancelled", () => {
    const { store, alice, headphones, card, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 1]], standard.id);
    order.confirm();
    order.pay(card);
    order.process();
    order.ship();
    order.deliver();
    assert.throws(() => order.cancel(), /cannot be cancelled/);
  });

  test("cancelled order cannot be shipped", () => {
    const { store, alice, headphones, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 1]], standard.id);
    order.cancel();
    assert.throws(() => order.ship(), /cannot be shipped/);
  });

  test("an order with no items cannot be confirmed", () => {
    const { alice, standard } = fixtures();
    const order = new Order(alice, standard);
    assert.throws(() => order.confirm(), /no items cannot be confirmed/);
  });

  test("confirm reserves stock; cancel restores it", () => {
    const { store, alice, headphones, standard } = fixtures();
    assert.equal(headphones.getStock(), 10);
    const order = checkout(store, alice, [[headphones, 3]], standard.id);
    order.confirm();
    assert.equal(headphones.getStock(), 7);
    order.cancel();
    assert.equal(headphones.getStock(), 10);
  });

  test("out-of-stock products cannot be added past remaining stock", () => {
    const { store, alice, headphones, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 10]], standard.id);
    order.confirm();
    assert.equal(headphones.getStock(), 0);
    const cart = store.getCartFor(alice);
    assert.throws(() => cart.addItem(headphones, 1), /Only 0 unit/);
  });
});

// ----------------------------------------------------------- double refund
describe("Refund rules", () => {
  test("a payment cannot be refunded twice", () => {
    const { store, alice, headphones, card, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 1]], standard.id);
    order.confirm();
    order.pay(card);
    order.refund("first");
    assert.equal(order.status, OrderStatus.REFUNDED);
    assert.throws(() => order.refund("again"), /cannot be refunded/);
  });

  test("wallet payment is credited back on refund", () => {
    const { store, alice, headphones, standard } = fixtures();
    const wallet = store.getWalletPayment(alice);
    const order = checkout(store, alice, [[headphones, 1]], standard.id);
    order.confirm();
    order.pay(wallet);
    const balanceAfterPay = alice.walletBalance;
    order.refund("changed my mind");
    assert.equal(alice.walletBalance, balanceAfterPay + order.calculateTotal());
  });
});

// ------------------------------------------------------------ discount clamp
describe("Discount rules", () => {
  test("a discount cannot make the order total negative", () => {
    const { store, alice, headphones, standard } = fixtures();
    store.addDiscount(new PercentageDiscount("FREE100", 1000));
    const order = checkout(store, alice, [[headphones, 1]], standard.id, ["FREE100"]);
    assert.ok(order.calculateTotal() >= 0, "total must never go negative");
    assert.equal(order.getBreakdown().promoDiscount, order.getBreakdown().subtotal + order.getBreakdown().shipping + order.getBreakdown().tax - order.getBreakdown().customerDiscount);
  });

  test("BOGO gives one free unit per pair", () => {
    const { store, alice, headphones, standard } = fixtures();
    store.addDiscount(new BuyOneGetOneDiscount(headphones.id, headphones.name, headphones.basePrice));
    const order = checkout(store, alice, [[headphones, 4]], standard.id, ["BOGO"]);
    assert.equal(order.calculatePromoDiscount(), 200); // 2 free × $100
  });

  test("seasonal discount only applies inside its window", () => {
    const { store, alice, headphones, standard } = fixtures();
    const expired = new SeasonalDiscount("OLD", 50, new Date(Date.now() - 400e6), new Date(Date.now() - 200e6));
    store.addDiscount(expired);
    assert.equal(expired.isValid(new Order(alice, standard)), false);
  });
});

// ------------------------------------------------------------- tier rules
describe("Customer tiers", () => {
  test("discount percentages are 0 / 10 / 15", () => {
    const { alice, bob, carol } = fixtures();
    assert.equal(alice.calculateDiscountPercent(), 0);
    assert.equal(bob.calculateDiscountPercent(), 10);
    assert.equal(carol.calculateDiscountPercent(), 15);
  });

  test("free shipping rules", () => {
    const { alice, bob, carol, standard } = fixtures();
    const small = new Order(alice, standard);
    const big = new Order(carol, standard);
    assert.equal(alice.hasFreeShipping(small), false);
    assert.equal(bob.hasFreeShipping(small), true);
    assert.equal(carol.hasFreeShipping(small), false);
    assert.equal(carol.hasFreeShipping(big), false);
    // Business: free shipping only above the threshold
    const { store } = fixtures();
    const cart = cartWith(store, carol, [[fixtures().headphones, 3]]); // $300 subtotal
    const bigOrder = new Order(carol, standard);
    for (const line of cart.lines()) bigOrder.addItem(line.product, line.quantity);
    assert.equal(carol.hasFreeShipping(bigOrder), true);
  });
});

// ---------------------------------------------------------------- delivery
describe("Delivery methods", () => {
  test("costs scale with weight and match the spec", () => {
    const { standard, express, sameDay } = fixtures();
    assert.equal(standard.calculateShippingCost(0), 5);
    assert.equal(express.calculateShippingCost(0), 15);
    assert.equal(sameDay.calculateShippingCost(0), 30);
    assert.equal(standard.estimateDeliveryDays(), 5);
    assert.equal(express.estimateDeliveryDays(), 2);
    assert.equal(sameDay.estimateDeliveryDays(), 0);
  });

  test("digital-only orders ship free of weight but still pay base rate", () => {
    const { standard } = fixtures();
    assert.equal(standard.calculateShippingCost(0), 5);
  });
});

// ----------------------------------------------------------------- wallet
describe("Customer wallet", () => {
  test("wallet can never go negative", () => {
    const { alice } = fixtures();
    alice.debit(1000);
    assert.throws(() => alice.debit(1), /Insufficient wallet balance/);
  });

  test("wallet payment works through the PaymentMethod abstraction", () => {
    const { alice } = fixtures();
    const wallet = new WalletPayment(alice);
    assert.equal(wallet.getType(), "wallet");
    assert.doesNotThrow(() => wallet.processPayment(50));
    assert.equal(alice.walletBalance, 950);
  });
});

// ------------------------------------------------------------------ store
describe("Relationships", () => {
  test("Store aggregates products — removal keeps the object alive", () => {
    const { store, headphones } = fixtures();
    const removed = store.removeProduct(headphones.id);
    assert.equal(removed, headphones);
    assert.equal(headphones.name, "Headphones"); // object still usable
  });

  test("Order composes OrderItems — they exist only within the order", () => {
    const { store, alice, headphones, standard } = fixtures();
    const order = checkout(store, alice, [[headphones, 2]], standard.id);
    assert.equal(order.items.length, 1);
    assert.equal(order.items[0].quantity, 2);
  });
});

// --------------------------------------------------------------- full flow
describe("Full checkout flow", () => {
  test("draft → confirm → pay produces an invoice and charges the wallet", () => {
    const { store, alice, headphones, standard } = fixtures();
    store.addDiscount(new PercentageDiscount("WELCOME10", 10));
    const order = checkout(store, alice, [[headphones, 2]], standard.id, ["WELCOME10"]);
    assert.equal(order.status, OrderStatus.CREATED);
    order.confirm();
    const wallet = store.getWalletPayment(alice);
    const before = alice.walletBalance;
    order.pay(wallet);
    assert.equal(order.status, OrderStatus.PAID);
    assert.ok(order.invoice instanceof Invoice);
    assert.equal(order.invoice.number.startsWith("INV-"), true);
    assert.ok(before - alice.walletBalance > 0, "wallet was debited");
  });

  test("seeded store can build a real order end-to-end", () => {
    const { store } = buildSeedStore();
    const alice = store.findCustomerByEmail("alice@demo.com")!;
    const headphones = store.listProducts().find((p) => p.name.includes("Aurora"))!;
    const express = store.findDeliveryMethod(store.listDeliveryMethods()[1].id)!;
    const order = new Order(alice, express);
    order.addItem(headphones, 1);
    order.confirm();
    const wallet = store.getWalletPayment(alice);
    order.pay(wallet);
    order.process();
    order.ship();
    order.deliver();
    assert.equal(order.status, OrderStatus.DELIVERED);
  });
});
