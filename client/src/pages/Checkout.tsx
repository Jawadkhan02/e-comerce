import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { Confetti } from "../components/Confetti";
import { IconBox, deliveryIcon, paymentIcon } from "../components/icons";
import { money, typeBadge } from "../lib/format";
import type { Order } from "../types";

export function Checkout() {
  const {
    cart,
    customer,
    deliveryMethods,
    paymentMethods,
    discounts,
    buildDraft,
    payOrder,
    notify,
  } = useStore();
  const navigate = useNavigate();

  const [deliveryId, setDeliveryId] = useState<string>("");
  const [paymentId, setPaymentId] = useState<string>("");
  const [codes, setCodes] = useState<string[]>([]);
  const [draft, setDraft] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const appliedDiscounts = useMemo(
    () => discounts.filter((d) => codes.includes(d.code)),
    [discounts, codes]
  );

  const availableDiscounts = useMemo(
    () => discounts.filter((d) => !codes.includes(d.code)),
    [discounts, codes]
  );

  const build = useCallback(
    async (dlv: string, cs: string[]) => {
      if (!dlv) return;
      try {
        const res = await buildDraft(dlv, cs);
        setDraft(res.order);
      } catch (error) {
        setDraft(null);
        notify("error", error instanceof Error ? error.message : "Checkout error");
      }
    },
    [buildDraft, notify]
  );

  useEffect(() => {
    if (deliveryMethods.length && !deliveryId) {
      setDeliveryId(deliveryMethods[0].id);
    }
    if (paymentMethods.length && !paymentId) {
      setPaymentId(paymentMethods[0].id);
    }
  }, [deliveryMethods, paymentMethods, deliveryId, paymentId]);

  useEffect(() => {
    if (deliveryId) void build(deliveryId, codes);
  }, [deliveryId, codes, build]);

  const toggleCode = (code: string) => {
    setCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const placeOrder = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const order = await payOrder(draft.id, paymentId);
      setPlacedOrder(order);
      setSuccess(true);
      setConfetti(true);
      window.setTimeout(() => setConfetti(false), 3200);
      notify("success", `Order ${order.shortId} placed and paid.`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------- success
  if (success && placedOrder) {
    return (
      <div className="pt-28 pb-20 px-4 max-w-3xl mx-auto">
        <Confetti show={confetti} />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 20 }}
          className="glass rounded-[2rem] p-8 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 300, damping: 14 }}
            className="w-20 h-20 mx-auto grid place-items-center rounded-full border-2 border-gold-500/60 bg-gold-500/10 text-gold-600 text-3xl shadow-glow"
          >
            <svg viewBox="0 0 24 24" className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4 12 5 5L20 7" />
            </svg>
          </motion.div>
          <p className="eyebrow text-gold-600 mt-6">Payment confirmed</p>
          <h1 className="font-display text-3xl font-semibold mt-2 text-ink-950">Order placed</h1>
          <p className="text-slate-500 mt-2">
            Order{" "}
            <span className="font-mono text-gold-700">{placedOrder.shortId}</span> is paid and
            moving through the lifecycle. We emailed a receipt to{" "}
            <span className="text-ink-950">{placedOrder.customer.email}</span>.
          </p>

          <div className="mt-8 grid sm:grid-cols-3 gap-4 text-left">
            <div className="rounded-2xl border border-slate-900/8 bg-white/60 p-4">
              <p className="eyebrow text-slate-400 text-[10px]">Invoice</p>
              <p className="font-mono text-sm text-ink-950 mt-1">{placedOrder.invoice?.number}</p>
            </div>
            <div className="rounded-2xl border border-slate-900/8 bg-white/60 p-4">
              <p className="eyebrow text-slate-400 text-[10px]">Total charged</p>
              <p className="font-display text-lg font-semibold text-gold-700 mt-1">
                {money(placedOrder.breakdown.total)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-900/8 bg-white/60 p-4">
              <p className="eyebrow text-slate-400 text-[10px]">Delivery</p>
              <p className="text-sm text-ink-950 mt-1">{placedOrder.delivery.name}</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={`/orders/${placedOrder.id}`}
              className="rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors"
            >
              Track order →
            </Link>
            <Link
              to="/"
              className="rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-950 border border-slate-900/15 hover:border-gold-500 transition-colors"
            >
              Keep shopping
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // ----------------------------------------------------------- empty cart
  if (!cart || cart.lines.length === 0) {
    return (
      <div className="pt-40 pb-24 px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-[2rem] max-w-md mx-auto p-10"
        >
          <span className="mx-auto grid place-items-center w-16 h-16 rounded-full border border-slate-900/10 text-slate-300">
            <IconBox className="w-7 h-7" />
          </span>
          <p className="eyebrow text-gold-600 mt-6">Nothing here yet</p>
          <h1 className="font-display text-2xl font-semibold mt-2 text-ink-950">Your cart is empty</h1>
          <p className="text-slate-500 mt-2 text-sm">Add a few products before heading to checkout.</p>
          <Link
            to="/"
            className="inline-block mt-6 rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors"
          >
            Browse catalogue
          </Link>
        </motion.div>
      </div>
    );
  }

  const b = draft?.breakdown;

  return (
    <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <p className="eyebrow text-gold-600">Finalise your order</p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink-950 mt-2">Checkout</h1>
        <p className="text-slate-500 mt-2 text-sm">
          Signed in as <span className="text-ink-950 font-medium">{customer?.name}</span> ·{" "}
          {customer?.tier} member ({customer?.discountPercent}% off
          {customer?.tier === "Premium" ? " + free shipping" : ""})
        </p>
      </motion.div>

      <div className="mt-10 grid lg:grid-cols-5 gap-6 items-start">
        {/* ----------------------------------------------- left column */}
        <div className="lg:col-span-3 space-y-6">
          {/* items */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[2rem] p-6">
            <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">
              Order items{" "}
              <span className="text-slate-400 text-sm font-normal">({cart.totalQuantity})</span>
            </h2>
            <div className="space-y-3">
              {cart.lines.map((line) => {
                const tb = typeBadge[line.product.type];
                return (
                  <div key={line.product.id} className="flex items-center gap-3 rounded-2xl border border-slate-900/8 bg-white/60 p-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-gold-50">
                      <img src={line.product.image} alt={line.product.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink-950 truncate">{line.product.name}</p>
                      <p className="text-[10px] mt-0.5">
                        <span className={`rounded-full px-1.5 py-0.5 uppercase tracking-wide ring-1 ring-inset ${tb.className}`}>{tb.label}</span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">{line.quantity} × {money(line.product.basePrice)}</p>
                      <p className="font-display font-semibold text-ink-950 text-sm">{money(line.lineTotal)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* delivery */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass rounded-[2rem] p-6">
            <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Delivery method</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {deliveryMethods.map((dm) => {
                const active = dm.id === deliveryId;
                const free = customer?.tier === "Premium";
                return (
                  <motion.button
                    key={dm.id}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setDeliveryId(dm.id)}
                    className={`relative rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-gold-500/60 bg-gold-500/10 shadow-glow-sm"
                        : "border-slate-900/8 bg-white/60 hover:border-gold-500/40"
                    }`}
                  >
                    <span className={`grid place-items-center w-10 h-10 rounded-xl border ${active ? "border-gold-500/40 bg-gold-500/10 text-gold-700" : "border-slate-900/10 text-slate-400"}`}>
                      {deliveryIcon(dm.icon)}
                    </span>
                    <p className="font-semibold text-sm text-ink-950 mt-3">{dm.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {dm.days === 0 ? "Same day" : `${dm.days} business days`}
                    </p>
                    <p className="font-display text-lg font-semibold text-gold-700 mt-2">
                      {free ? (
                        <span className="text-gold-600">Free</span>
                      ) : (
                        <AnimatedNumber value={dm.baseRate} />
                      )}
                    </p>
                    {active && (
                      <motion.span layoutId="deliveryCheck" className="absolute top-3 right-3 text-gold-700 text-sm">
                        ✓
                      </motion.span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.section>

          {/* discounts */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass rounded-[2rem] p-6">
            <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Promotions &amp; discounts</h2>
            <div className="flex flex-wrap gap-2">
              {availableDiscounts.map((d) => (
                <button
                  key={d.code}
                  onClick={() => toggleCode(d.code)}
                  className="group rounded-xl border border-slate-900/8 bg-white/60 hover:border-gold-500/60 hover:bg-gold-500/10 px-3 py-2 text-left transition-colors"
                >
                  <span className="block font-mono text-xs font-bold text-gold-700 group-hover:animate-pulse">
                    {d.code}
                  </span>
                  <span className="block text-[11px] text-slate-500 max-w-[180px] truncate">{d.description}</span>
                </button>
              ))}
            </div>
            {appliedDiscounts.length > 0 && (
              <div className="mt-3 space-y-2">
                {appliedDiscounts.map((d) => (
                  <motion.div
                    key={d.code}
                    layout
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-2 rounded-xl border border-gold-500/30 bg-gold-500/10 px-3 py-2"
                  >
                    <span className="font-mono text-xs font-bold text-gold-700">{d.code}</span>
                    <span className="text-xs text-slate-600 flex-1 truncate">{d.description}</span>
                    <button onClick={() => toggleCode(d.code)} className="text-slate-500 hover:text-rose-600 text-xs">✕</button>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.section>

          {/* payment */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass rounded-[2rem] p-6">
            <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Payment method</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {paymentMethods.map((pm) => {
                const active = pm.id === paymentId;
                return (
                  <motion.button
                    key={pm.id}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setPaymentId(pm.id)}
                    className={`relative rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-gold-500/60 bg-gold-500/10 shadow-glow-sm"
                        : "border-slate-900/8 bg-white/60 hover:border-gold-500/40"
                    }`}
                  >
                    <span className={`grid place-items-center w-10 h-10 rounded-xl border ${active ? "border-gold-500/40 bg-gold-500/10 text-gold-700" : "border-slate-900/10 text-slate-400"}`}>
                      {paymentIcon(pm.type)}
                    </span>
                    <p className="font-semibold text-sm text-ink-950 mt-3">{pm.label}</p>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">{pm.maskedDetail}</p>
                    {active && (
                      <motion.span layoutId="paymentCheck" className="absolute top-3 right-3 text-gold-700 text-sm">✓</motion.span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.section>
        </div>

        {/* --------------------------------------------------- summary */}
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2 glass rounded-[2rem] p-6 lg:sticky lg:top-24"
        >
          <h2 className="font-display font-semibold text-2xl text-ink-950 mb-5">Order summary</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Product subtotal</dt>
              <dd className="text-ink-950 font-medium"><AnimatedNumber value={b?.subtotal ?? cart.subtotal} /></dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 flex items-center gap-1">
                Shipping
                <span className="text-[10px] text-slate-500">({draft?.delivery.name})</span>
              </dt>
              <dd className={`font-medium ${b && b.shipping === 0 ? "text-gold-700" : "text-ink-950"}`}>
                {b ? (b.shipping === 0 ? "Free" : <AnimatedNumber value={b.shipping} />) : "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tax (10%)</dt>
              <dd className="text-ink-950 font-medium">{b ? <AnimatedNumber value={b.tax} /> : "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Customer discount</dt>
              <dd className="text-gold-700 font-medium">− {b ? <AnimatedNumber value={b.customerDiscount} /> : "—"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Promo discount</dt>
              <dd className="text-gold-700 font-medium">− {b ? <AnimatedNumber value={b.promoDiscount} /> : "—"}</dd>
            </div>
            <div className="border-t border-slate-900/10 pt-3 flex justify-between items-center">
              <dt className="font-display font-semibold text-ink-950">Final amount</dt>
              <dd className="font-display text-2xl font-bold text-gradient">
                {b ? <AnimatedNumber value={b.total} /> : "—"}
              </dd>
            </div>
          </dl>

          <motion.button
            whileTap={{ scale: 0.97 }}
            whileHover={{ scale: 1.01 }}
            onClick={placeOrder}
            disabled={busy || !draft}
            className="mt-6 w-full rounded-full py-3.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-100 bg-ink-950 hover:bg-gold-600 shadow-glow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-gold-100/40 border-t-gold-100 animate-spin" />
                Processing payment…
              </span>
            ) : (
              `Pay ${b ? money(b.total) : ""}`
            )}
          </motion.button>

          <p className="mt-3 text-[11px] text-slate-500 text-center">
            Payment is processed by <span className="text-slate-600">paymentMethod.processPayment()</span> — the
            order never knows which provider it is.
          </p>
        </motion.aside>
      </div>
    </div>
  );
}
