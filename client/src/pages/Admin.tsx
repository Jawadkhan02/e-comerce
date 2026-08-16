import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { api } from "../api/client";
import { useStore } from "../context/StoreContext";
import { StatusBadge } from "../components/StatusBadge";
import { LifecycleTimeline } from "../components/LifecycleTimeline";
import { IconBox } from "../components/icons";
import { money } from "../lib/format";
import type { Order, Product, Customer } from "../types";

const advanceLabel: Record<string, string> = {
  PAID: "Process",
  PROCESSING: "Ship",
  SHIPPED: "Deliver",
};

export function Admin() {
  const { admin, adminLogin, adminDemo, logout, products, notify, refreshCatalog, refreshOrders, advanceOrder, refundOrder } = useStore();
  const [email, setEmail] = useState("admin@demo.com");
  const [password, setPassword] = useState("admin123");
  const [authBusy, setAuthBusy] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState<Record<string, number>>({});
  const [topUp, setTopUp] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    const [o, c] = await Promise.all([
      api.get<Order[]>("/admin/orders"),
      api.get<Customer[]>("/admin/customers"),
    ]);
    setOrders(o);
    setCustomers(c);
  }, []);

  useEffect(() => {
    if (admin) {
      load().catch((e) => notify("error", e instanceof Error ? e.message : "Could not load admin data"));
    }
  }, [admin, load, notify]);

  const submitLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await adminLogin(email, password);
      notify("success", "Signed in to admin dashboard.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Login failed");
    } finally {
      setAuthBusy(false);
    }
  };

  const demoAdmin = async () => {
    setAuthBusy(true);
    try {
      await adminDemo();
      notify("success", "Signed in to admin dashboard.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Login failed");
    } finally {
      setAuthBusy(false);
    }
  };

  const stats = useMemo(() => {
    const revenue = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED" && o.status !== "CREATED" && o.status !== "CONFIRMED")
      .reduce((sum, o) => sum + o.breakdown.total, 0);
    const active = orders.filter((o) => ["PAID", "PROCESSING", "SHIPPED"].includes(o.status)).length;
    return { revenue, active, count: orders.length };
  }, [orders]);

  const doAdvance = async (id: string) => {
    setBusy(id);
    try {
      const updated = await advanceOrder(id);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify("info", `Order moved to ${updated.status.toLowerCase()}.`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot advance");
    } finally {
      setBusy(null);
    }
  };

  const doRefund = async (id: string) => {
    setBusy(id);
    try {
      const updated = await refundOrder(id);
      setOrders((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify("success", "Refund issued.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot refund");
    } finally {
      setBusy(null);
    }
  };

  const doRestock = async (productId: string) => {
    const qty = restockQty[productId] ?? 0;
    if (!qty || qty <= 0) {
      notify("error", "Enter a restock quantity first.");
      return;
    }
    setBusy(productId);
    try {
      await api.post("/admin/products/restock", { productId, quantity: qty });
      await refreshCatalog();
      setRestockQty((r) => ({ ...r, [productId]: 0 }));
      notify("success", `+${qty} units restocked.`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot restock");
    } finally {
      setBusy(null);
    }
  };

  const doTopUp = async (customerId: string, amount: number) => {
    if (!amount || amount <= 0) return;
    setBusy(customerId);
    try {
      const updated = await api.post<Customer>(`/admin/customers/${customerId}/topup`, { amount });
      setCustomers((prev) => prev.map((c) => (c.id === customerId ? updated : c)));
      notify("success", "Wallet topped up.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot top up");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {!admin ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto mt-16">
          <div className="glass rounded-[2rem] p-8">
            <div className="w-14 h-14 rounded-2xl grid place-items-center bg-gold-500/10 border border-gold-500/40 text-gold-700 text-2xl">
              <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
              </svg>
            </div>
            <p className="eyebrow text-gold-600 mt-5">Restricted</p>
            <h1 className="font-display text-3xl font-semibold text-ink-950 mt-1">Admin access</h1>
            <p className="text-sm text-slate-500 mt-1">
              Sign in with an administrator account to manage orders, inventory and customers.
            </p>
            <form onSubmit={submitLogin} className="mt-6 space-y-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded-xl bg-white/70 border border-slate-900/10 px-4 py-2.5 text-sm text-ink-950 outline-none focus:border-gold-500/60 transition-colors"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl bg-white/70 border border-slate-900/10 px-4 py-2.5 text-sm text-ink-950 outline-none focus:border-gold-500/60 transition-colors"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-100 bg-ink-950 hover:bg-gold-600 disabled:opacity-50 transition-colors"
              >
                {authBusy ? "Signing in…" : "Sign in"}
              </button>
            </form>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex-1 h-px bg-slate-900/10" />
              <span className="text-[11px] uppercase tracking-wider text-slate-400">or</span>
              <span className="flex-1 h-px bg-slate-900/10" />
            </div>
            <button
              onClick={demoAdmin}
              disabled={authBusy}
              className="mt-4 w-full rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink-950 border border-slate-900/15 hover:border-gold-500 disabled:opacity-50 transition-colors"
            >
              Demo admin — one click
            </button>
            <p className="mt-4 text-xs text-slate-400 text-center">
              Demo credentials: <span className="font-mono text-gold-700">admin@demo.com</span> /{" "}
              <span className="font-mono text-gold-700">admin123</span>
            </p>
          </div>
        </motion.div>
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <p className="eyebrow text-gold-600">Operations console</p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink-950 mt-2">Admin dashboard</h1>
            <p className="text-slate-500 mt-2 text-sm">
              Signed in as <span className="text-ink-950 font-medium">{admin.name}</span> — drive orders through the lifecycle and manage inventory.
            </p>
          </motion.div>
        </div>
        <button
          onClick={logout}
          className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors"
        >
          Sign out
        </button>
      </div>

      {/* stats */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: "Total orders", value: String(stats.count), icon: "orders", accent: "from-gold-500/15 to-gold-300/5" },
          { label: "In fulfilment", value: String(stats.active), icon: "active", accent: "from-amber-500/15 to-orange-500/5" },
          { label: "Revenue (paid)", value: money(stats.revenue), icon: "revenue", accent: "from-gold-500/20 to-gold-300/5" },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className={`glass rounded-[2rem] p-6 bg-gradient-to-br ${s.accent}`}
          >
            <span className="grid place-items-center w-11 h-11 rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-700">
              {s.icon === "orders" ? (
                <IconBox className="w-5 h-5" />
              ) : s.icon === "active" ? (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 21v-7m5 7v-9m5 9V8m5 13V4" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 3v18M6 3l14 6-14 6" />
                </svg>
              )}
            </span>
            <p className="font-display text-3xl font-semibold text-ink-950 mt-4">{s.value}</p>
            <p className="eyebrow text-slate-400 text-[10px] mt-1">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* orders */}
      <section className="mt-10">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px w-8 bg-gold-500/60" />
          <h2 className="font-display text-2xl font-semibold text-ink-950">Orders</h2>
        </div>
        <div className="space-y-3">
          {orders.length === 0 && <p className="text-slate-500 text-sm">No orders yet.</p>}
          {orders.map((order, i) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="glass rounded-[2rem] p-5"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-[140px]">
                  <p className="font-mono text-sm font-semibold text-ink-950">#{order.shortId}</p>
                  <p className="text-xs text-slate-500">{order.customer.name} · {order.customer.tier}</p>
                </div>
                <StatusBadge status={order.status} size="sm" />
                <p className="font-display font-semibold text-ink-950 ml-auto">{money(order.breakdown.total)}</p>
                <div className="flex gap-2">
                  {advanceLabel[order.status] && (
                    <button
                      onClick={() => doAdvance(order.id)}
                      disabled={busy === order.id}
                      className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-100 bg-ink-950 hover:bg-gold-600 disabled:opacity-50 transition-colors"
                    >
                      {advanceLabel[order.status]} →
                    </button>
                  )}
                  {["PAID", "PROCESSING", "SHIPPED"].includes(order.status) && (
                    <button
                      onClick={() => doRefund(order.id)}
                      disabled={busy === order.id}
                      className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors"
                    >
                      Refund
                    </button>
                  )}
                </div>
              </div>
              <div className="mt-4">
                <LifecycleTimeline status={order.status} />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* inventory */}
      <section className="mt-12">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px w-8 bg-gold-500/60" />
          <h2 className="font-display text-2xl font-semibold text-ink-950">Inventory</h2>
        </div>
        <div className="glass rounded-[2rem] overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left eyebrow text-[10px] text-slate-400 border-b border-slate-900/10">
                <th className="px-5 py-3">Product</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Price</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3 text-right">Restock</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-slate-900/8 last:border-0 hover:bg-white/50 transition-colors">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2.5">
                      <img src={p.image} alt="" className="w-8 h-8 rounded-lg object-cover bg-gold-50" />
                      <span className="font-medium text-ink-950">{p.name}</span>
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-500 capitalize">{p.type}</td>
                  <td className="px-5 py-3 text-ink-950">{money(p.basePrice)}</td>
                  <td className="px-5 py-3">
                    {p.stock === null ? (
                      <span className="text-slate-500">—</span>
                    ) : (
                      <span className={`font-mono ${p.stock === 0 ? "text-rose-500" : "text-gold-700"}`}>{p.stock}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {p.stock !== null && (
                      <span className="inline-flex gap-2 items-center">
                        <input
                          type="number"
                          min={0}
                          value={restockQty[p.id] ?? 0}
                          onChange={(e) => setRestockQty((r) => ({ ...r, [p.id]: Number(e.target.value) }))}
                          className="w-16 rounded-lg bg-white/70 border border-slate-900/10 px-2 py-1 text-sm text-ink-950 outline-none focus:border-gold-500/60"
                        />
                        <button
                          onClick={() => doRestock(p.id)}
                          disabled={busy === p.id}
                          className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-slate-900/15 hover:border-gold-500 text-ink-950 disabled:opacity-50 transition-colors"
                        >
                          Restock
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* customers */}
      <section className="mt-12">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-px w-8 bg-gold-500/60" />
          <h2 className="font-display text-2xl font-semibold text-ink-950">Customers</h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {customers.map((c, i) => (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-[2rem] p-6"
            >
              <div className="flex items-center gap-3">
                <span className={`grid place-items-center w-10 h-10 rounded-full bg-${c.tierColor}-400 text-sm font-bold text-slate-900`}>
                  {c.name.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-ink-950 truncate">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.tier} · {c.discountPercent}% off
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-600">
                Wallet <span className="font-display font-semibold text-gold-700">{money(c.walletBalance)}</span>
              </p>
              <p className="text-xs text-slate-500">{c.ordersCount} order(s)</p>
              <div className="mt-4 flex gap-2">
                <input
                  type="number"
                  min={1}
                  placeholder="Top up $"
                  className="flex-1 rounded-lg bg-white/70 border border-slate-900/10 px-2 py-1 text-sm text-ink-950 outline-none focus:border-gold-500/60"
                  onChange={(e) => setTopUp((t) => ({ ...t, [c.id]: Number(e.target.value) }))}
                />
                <button
                  onClick={() => doTopUp(c.id, topUp[c.id] ?? 0)}
                  disabled={busy === c.id}
                  className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-slate-900/15 hover:border-gold-500 text-ink-950 disabled:opacity-50 transition-colors"
                >
                  Top up
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </section>
      </>
      )}
    </div>
  );
}
