import { Router } from "express";
import { Store } from "../domain/Store.js";
import { AuthService, type CustomerTier } from "../services/AuthService.js";
import { CheckoutService } from "../services/CheckoutService.js";
import { OrderService } from "../services/OrderService.js";
import { AdminService } from "../services/AdminService.js";
import { Customer } from "../domain/Customer.js";
import {
  serializeProduct,
  serializeCustomer,
  serializeDeliveryMethod,
  serializePaymentMethod,
  serializeDiscount,
  serializeOrder,
} from "./serializers.js";

export function buildRouter(store: Store) {
  const auth = new AuthService(store);
  const checkout = new CheckoutService(store);
  const orders = new OrderService(store);
  const admin = new AdminService(store);

  const router = Router();
  const handle = <T>(fn: () => T): T => {
    try {
      return fn();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected error.";
      throw new ApiError(400, message);
    }
  };

  // ---------------------------------------------------------------- auth
  router.post("/auth/register", (req, res) => {
    const { name, email, password, tier } = req.body as {
      name: string;
      email: string;
      password: string;
      tier?: CustomerTier;
    };
    if (!name || !email || !password) throw new ApiError(400, "Name, email and password are required.");
    const result = handle(() => auth.registerCustomer(name, email, password, tier ?? "regular"));
    res.json({ token: result.token, customer: serializeCustomer(result.customer) });
  });

  router.post("/auth/login", (req, res) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = handle(() => auth.login(email, password));
    res.json(result);
  });

  router.post("/auth/demo", (req, res) => {
    const { email } = req.body as { email: string };
    const result = handle(() => auth.demoLogin(email));
    res.json(result);
  });

  router.get("/auth/me", (req, res) => {
    const user = requireUser(req, auth);
    if (user instanceof Customer) {
      res.json(serializeCustomer(user));
    } else {
      res.json({ role: "admin", name: user.name, email: user.email });
    }
  });

  // ------------------------------------------------------------- catalogue
  router.get("/products", (_req, res) => {
    res.json(store.listProducts().map(serializeProduct));
  });

  router.get("/products/:id", (req, res) => {
    const product = handle(() => {
      const p = store.findProduct(req.params.id);
      if (!p) throw new Error("Product not found.");
      return p;
    });
    res.json(serializeProduct(product as never));
  });

  router.get("/delivery-methods", (_req, res) => {
    res.json(store.listDeliveryMethods().map(serializeDeliveryMethod));
  });

  router.get("/payment-methods", (req, res) => {
    const methods = [...store.listPaymentMethods()];
    const customer = tryCustomer(req, auth);
    if (customer) {
      methods.push(store.getWalletPayment(customer));
    }
    res.json(methods.map(serializePaymentMethod));
  });

  router.get("/discounts", (_req, res) => {
    res.json(store.listDiscounts().map(serializeDiscount));
  });

  // ----------------------------------------------------------------- cart
  router.get("/cart", (req, res) => {
    const customer = requireCustomer(req, auth);
    const cart = store.getCartFor(customer);
    res.json({
      lines: cart.lines().map((line) => ({
        product: serializeProduct(line.product),
        quantity: line.quantity,
        lineTotal: Math.round(line.product.calculatePrice(line.quantity) * 100) / 100,
      })),
      totalQuantity: cart.totalQuantity(),
      subtotal: Math.round(cart.calculateSubtotal() * 100) / 100,
    });
  });

  router.post("/cart/items", (req, res) => {
    const customer = requireCustomer(req, auth);
    const { productId, quantity = 1 } = req.body as { productId: string; quantity?: number };
    const cart = store.getCartFor(customer);
    handle(() => {
      const product = store.findProduct(productId);
      if (!product) throw new Error("Product not found.");
      cart.addItem(product, quantity);
    });
    res.json(serializeCart(cart));
  });

  router.patch("/cart/items/:productId", (req, res) => {
    const customer = requireCustomer(req, auth);
    const cart = store.getCartFor(customer);
    const { quantity } = req.body as { quantity: number };
    handle(() => cart.updateQuantity(req.params.productId, quantity));
    res.json(serializeCart(cart));
  });

  router.delete("/cart/items/:productId", (req, res) => {
    const customer = requireCustomer(req, auth);
    const cart = store.getCartFor(customer);
    cart.removeItem(req.params.productId);
    res.json(serializeCart(cart));
  });

  router.delete("/cart", (req, res) => {
    const customer = requireCustomer(req, auth);
    store.getCartFor(customer).clear();
    res.json(serializeCart(store.getCartFor(customer)));
  });

  // -------------------------------------------------------------- checkout
  router.post("/checkout/draft", (req, res) => {
    const customer = requireCustomer(req, auth);
    const { deliveryMethodId, discountCodes = [] } = req.body as {
      deliveryMethodId: string;
      discountCodes?: string[];
    };
    const draft = handle(() => checkout.buildDraft(customer.id, deliveryMethodId, discountCodes));
    res.json({
      order: serializeOrder(draft.order),
      breakdown: draft.breakdown,
    });
  });

  router.post("/checkout/discounts/validate", (req, res) => {
    const customer = requireCustomer(req, auth);
    const { deliveryMethodId, code } = req.body as { deliveryMethodId: string; code: string };
    const discount = store.findDiscount(code);
    if (!discount) throw new ApiError(400, `Unknown discount code "${code}".`);
    const draft = checkout.buildDraft(customer.id, deliveryMethodId, [code]);
    res.json({
      discount: serializeDiscount(discount),
      promoDiscount: Math.round(draft.breakdown.promoDiscount * 100) / 100,
    });
  });

  router.post("/checkout/:orderId/pay", (req, res) => {
    const customer = requireCustomer(req, auth);
    const { paymentMethodId } = req.body as { paymentMethodId: string };
    const result = handle(() => checkout.confirmAndPay(req.params.orderId, paymentMethodId, customer.id));
    res.json({ order: serializeOrder(result.order), customer: serializeCustomer(result.customer) });
  });

  router.get("/checkout/:orderId/quote", (req, res) => {
    const breakdown = handle(() => checkout.recalc(req.params.orderId));
    res.json({ breakdown });
  });

  // ---------------------------------------------------------------- orders
  router.get("/orders", (req, res) => {
    const customer = requireCustomer(req, auth);
    res.json(orders.listOrders(customer.id).map(serializeOrder));
  });

  router.get("/orders/:id", (req, res) => {
    const customer = requireCustomer(req, auth);
    const order = handle(() => {
      const o = orders.getOrder(req.params.id);
      if (o.customer.id !== customer.id) throw new Error("Not your order.");
      return o;
    });
    res.json(serializeOrder(order as never));
  });

  router.post("/orders/:id/cancel", (req, res) => {
    const customer = requireCustomer(req, auth);
    const { reason } = req.body as { reason?: string };
    const order = handle(() => orders.cancel(req.params.id, customer.id, reason));
    res.json(serializeOrder(order));
  });

  router.post("/orders/:id/refund", (req, res) => {
    requireCustomer(req, auth);
    const { reason } = req.body as { reason?: string };
    const order = handle(() => orders.refund(req.params.id, reason));
    res.json(serializeOrder(order));
  });

  // ----------------------------------------------------------------- admin
  router.use("/admin", requireAdmin(auth));
  router.get("/admin/orders", (_req, res) => {
    res.json(orders.listOrders().map(serializeOrder));
  });

  router.get("/admin/customers", (_req, res) => {
    res.json(admin.listCustomers().map(serializeCustomer));
  });

  router.post("/admin/orders/:id/advance", (_req, res) => {
    const order = handle(() => orders.advance(_req.params.id));
    res.json(serializeOrder(order));
  });

  router.post("/admin/orders/:id/refund", (_req, res) => {
    const order = handle(() => orders.refund(_req.params.id));
    res.json(serializeOrder(order));
  });

  router.post("/admin/products/restock", (_req, res) => {
    const { productId, quantity } = _req.body as { productId: string; quantity: number };
    const product = handle(() => admin.restock(productId, quantity));
    res.json(serializeProduct(product));
  });

  router.post("/admin/customers/:id/topup", (_req, res) => {
    const { amount } = _req.body as { amount: number };
    const customer = handle(() => admin.topUpWallet(_req.params.id, amount));
    res.json(serializeCustomer(customer));
  });

  // -------------------------------------------------------------- bootstrap
  if (store.listCustomers().length === 0) {
    // Handled by seed data in index.ts.
  }

  return router;
}

// ----------------------------------------------------------------- helpers
class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function serializeCart(cart: import("../domain/ShoppingCart.js").ShoppingCart) {
  return {
    lines: cart.lines().map((line) => ({
      product: serializeProduct(line.product),
      quantity: line.quantity,
      lineTotal: Math.round(line.product.calculatePrice(line.quantity) * 100) / 100,
    })),
    totalQuantity: cart.totalQuantity(),
    subtotal: Math.round(cart.calculateSubtotal() * 100) / 100,
  };
}

function bearerToken(req: { headers: Record<string, unknown> }): string {
  const header = req.headers["authorization"] as string | undefined;
  if (!header || !header.startsWith("Bearer ")) return "";
  return header.slice(7);
}

function requireCustomer(
  req: { headers: Record<string, unknown> },
  auth: AuthService
): Customer {
  const user = auth.authenticate(bearerToken(req));
  if (!user) throw new ApiError(401, "Authentication required.");
  if (!(user instanceof Customer)) throw new ApiError(403, "Customers only.");
  return user;
}

/** Like requireCustomer but returns null for guests (public routes). */
function tryCustomer(
  req: { headers: Record<string, unknown> },
  auth: AuthService
): Customer | null {
  const user = auth.authenticate(bearerToken(req));
  return user instanceof Customer ? user : null;
}

function requireUser(
  req: { headers: Record<string, unknown> },
  auth: AuthService
): Customer | import("../domain/User.js").Admin {
  const user = auth.authenticate(bearerToken(req));
  if (!user) throw new ApiError(401, "Authentication required.");
  return user;
}

function requireAdmin(auth: AuthService): import("express").RequestHandler {
  return (req, _res, next) => {
    const user = auth.authenticate(bearerToken(req));
    if (!user) throw new ApiError(401, "Authentication required.");
    if (user instanceof Customer) throw new ApiError(403, "Admins only.");
    next();
  };
}

export { ApiError };
