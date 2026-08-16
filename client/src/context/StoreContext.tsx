import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setToken, clearToken, ApiError } from "../api/client";
import type { Customer, Product, DeliveryMethod, PaymentMethod, Discount, Cart, Order } from "../types";

export interface Toast {
  id: number;
  kind: "success" | "error" | "info";
  message: string;
}

export interface AdminSession {
  name: string;
  email: string;
}

interface DraftResult {
  order: Order;
}

interface StoreContextValue {
  customer: Customer | null;
  admin: AdminSession | null;
  products: Product[];
  deliveryMethods: DeliveryMethod[];
  paymentMethods: PaymentMethod[];
  discounts: Discount[];
  cart: Cart | null;
  orders: Order[];
  toasts: Toast[];
  loading: boolean;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  login: (email: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<AdminSession>;
  adminDemo: () => Promise<AdminSession>;
  logout: () => void;
  notify: (kind: Toast["kind"], message: string) => void;
  dismissToast: (id: number) => void;
  refreshCatalog: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  addToCart: (productId: string, quantity?: number) => Promise<void>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  buildDraft: (deliveryMethodId: string, discountCodes: string[]) => Promise<DraftResult>;
  payOrder: (orderId: string, paymentMethodId: string) => Promise<Order>;
  cancelOrder: (orderId: string, reason?: string) => Promise<Order>;
  refundOrder: (orderId: string, reason?: string) => Promise<Order>;
  advanceOrder: (orderId: string) => Promise<Order>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

let toastId = 0;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [deliveryMethods, setDeliveryMethods] = useState<DeliveryMethod[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);

  const notify = useCallback((kind: Toast["kind"], message: string) => {
    const id = ++toastId;
    setToasts((t) => [...t, { id, kind, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const refreshCatalog = useCallback(async () => {
    const [p, d, pm, ds] = await Promise.all([
      api.get<Product[]>("/products"),
      api.get<DeliveryMethod[]>("/delivery-methods"),
      api.get<PaymentMethod[]>("/payment-methods"),
      api.get<Discount[]>("/discounts"),
    ]);
    setProducts(p);
    setDeliveryMethods(d);
    setPaymentMethods(pm);
    setDiscounts(ds);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const c = await api.get<Cart>("/cart");
      setCart(c);
    } catch {
      setCart(null);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const o = await api.get<Order[]>("/orders");
      setOrders(o);
    } catch {
      /* not signed in */
    }
  }, []);

  const login = useCallback(
    async (email: string) => {
      const res = await api.post<{ token: string }>("/auth/demo", { email });
      setToken(res.token);
      setAdmin(null);
      const me = await api.get<Customer>("/auth/me");
      setCustomer(me);
      await Promise.all([refreshCatalog(), refreshCart(), refreshOrders()]);
      notify("success", `Signed in as ${me.name}`);
    },
    [notify, refreshCatalog, refreshCart, refreshOrders]
  );

  const adminLogin = useCallback(
    async (email: string, password: string): Promise<AdminSession> => {
      const res = await api.post<{ token: string }>("/auth/login", { email, password });
      setToken(res.token);
      setCustomer(null);
      setCart(null);
      setOrders([]);
      const me = await api.get<{ role: string; name: string; email: string }>("/auth/me");
      if (me.role !== "admin") {
        clearToken();
        throw new Error("This account is not an administrator.");
      }
      setAdmin({ name: me.name, email: me.email });
      return { name: me.name, email: me.email };
    },
    []
  );

  const adminDemo = useCallback(async (): Promise<AdminSession> => {
    return adminLogin("admin@demo.com", "admin123");
  }, [adminLogin]);

  const logout = useCallback(() => {
    clearToken();
    setCustomer(null);
    setAdmin(null);
    setCart(null);
    setOrders([]);
  }, []);

  const addToCart = useCallback(
    async (productId: string, quantity = 1) => {
      await api.post("/cart/items", { productId, quantity });
      await refreshCart();
    },
    [refreshCart]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      await api.patch(`/cart/items/${productId}`, { quantity });
      await refreshCart();
    },
    [refreshCart]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      await api.del(`/cart/items/${productId}`);
      await refreshCart();
    },
    [refreshCart]
  );

  const clearCart = useCallback(async () => {
    await api.del("/cart");
    await refreshCart();
  }, [refreshCart]);

  const buildDraft = useCallback(
    async (deliveryMethodId: string, discountCodes: string[]) => {
      return api.post<DraftResult>("/checkout/draft", { deliveryMethodId, discountCodes });
    },
    []
  );

  const payOrder = useCallback(
    async (orderId: string, paymentMethodId: string) => {
      const res = await api.post<{ order: Order; customer: Customer }>(`/checkout/${orderId}/pay`, {
        paymentMethodId,
      });
      setCustomer(res.customer);
      await Promise.all([refreshOrders(), refreshCart()]);
      return res.order;
    },
    [refreshOrders, refreshCart]
  );

  const cancelOrder = useCallback(
    async (orderId: string, reason?: string) => {
      const order = await api.post<Order>(`/orders/${orderId}/cancel`, { reason });
      await Promise.all([refreshOrders(), refreshCart()]);
      return order;
    },
    [refreshOrders, refreshCart]
  );

  const refundOrder = useCallback(
    async (orderId: string, reason?: string) => {
      const order = await api.post<Order>(`/orders/${orderId}/refund`, { reason });
      await refreshOrders();
      return order;
    },
    [refreshOrders]
  );

  const advanceOrder = useCallback(
    async (orderId: string) => {
      const order = await api.post<Order>(`/admin/orders/${orderId}/advance`, {});
      await Promise.all([refreshOrders(), refreshCart()]);
      return order;
    },
    [refreshOrders, refreshCart]
  );

  // boot: load everything
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const me = await api.get<Customer | { role: string; name: string; email: string }>("/auth/me").catch(() => null);
        if (me && "role" in me && me.role === "admin") {
          setAdmin({ name: me.name, email: me.email });
        } else if (me && "id" in me) {
          setCustomer(me);
        }
        await refreshCatalog();
        if (me && "id" in me) {
          await Promise.all([refreshCart(), refreshOrders()]);
        }
      } catch (error) {
        if (error instanceof ApiError) notify("error", error.message);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      customer,
      admin,
      products,
      deliveryMethods,
      paymentMethods,
      discounts,
      cart,
      orders,
      toasts,
      loading,
      cartOpen,
      setCartOpen,
      login,
      adminLogin,
      adminDemo,
      logout,
      notify,
      dismissToast,
      refreshCatalog,
      refreshCart,
      refreshOrders,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      buildDraft,
      payOrder,
      cancelOrder,
      refundOrder,
      advanceOrder,
    }),
    [
      customer,
      admin,
      products,
      deliveryMethods,
      paymentMethods,
      discounts,
      cart,
      orders,
      toasts,
      loading,
      cartOpen,
      setCartOpen,
      login,
      adminLogin,
      adminDemo,
      logout,
      notify,
      dismissToast,
      refreshCatalog,
      refreshCart,
      refreshOrders,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      buildDraft,
      payOrder,
      cancelOrder,
      refundOrder,
      advanceOrder,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
