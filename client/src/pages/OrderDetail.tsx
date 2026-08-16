import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";
import { StatusBadge } from "../components/StatusBadge";
import { LifecycleTimeline } from "../components/LifecycleTimeline";
import { IconSearch, IconDownload } from "../components/icons";
import { money, typeBadge, statusMeta } from "../lib/format";

const cancollable = new Set(["CREATED", "CONFIRMED"]);
const refundable = new Set(["PAID", "PROCESSING", "SHIPPED"]);

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { orders, customer, refreshOrders, cancelOrder, refundOrder, notify } = useStore();
  const [busy, setBusy] = useState(false);

  const order = orders.find((o) => o.id === id);

  useEffect(() => {
    if (!order && id) refreshOrders();
  }, [order, id, refreshOrders]);

  const doCancel = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await cancelOrder(order.id);
      notify("info", "Order cancelled — stock has been returned to inventory.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot cancel");
    } finally {
      setBusy(false);
    }
  };

  const doRefund = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await refundOrder(order.id);
      notify("success", "Refund processed and payment reversed.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot refund");
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <div className="pt-40 pb-24 px-4 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[2rem] max-w-md mx-auto p-10">
          <span className="mx-auto grid place-items-center w-16 h-16 rounded-full border border-slate-900/10 text-slate-300">
            <IconSearch className="w-7 h-7" />
          </span>
          <p className="eyebrow text-gold-600 mt-6">Not found</p>
          <h1 className="font-display text-2xl font-semibold mt-2 text-ink-950">Order not found</h1>
          <p className="text-slate-500 mt-2 text-sm">It may have been placed under a different account.</p>
          <Link to="/orders" className="inline-block mt-6 rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors">
            Back to orders
          </Link>
        </motion.div>
      </div>
    );
  }

  const dt = new Date(order.createdAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <Link to="/orders" className="text-sm text-slate-500 hover:text-gold-700 transition-colors">
        ← Back to orders
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-4 glass rounded-[2rem] p-6"
      >
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div>
            <p className="eyebrow text-gold-600">Order detail</p>
            <h1 className="font-display text-3xl font-semibold text-ink-950 mt-2">
              Order <span className="font-mono">#{order.shortId}</span>
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Placed {dt} by <span className="text-ink-950">{order.customer.name}</span>
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="mt-6">
          <LifecycleTimeline status={order.status} />
        </div>

        {(cancollable.has(order.status) || refundable.has(order.status)) && customer?.id === order.customer.id && (
          <div className="mt-6 flex flex-wrap gap-2">
            {cancollable.has(order.status) && (
              <button
                onClick={doCancel}
                disabled={busy}
                className="rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              >
                {busy ? "Working…" : "Cancel order"}
              </button>
            )}
            {refundable.has(order.status) && (
              <button
                onClick={doRefund}
                disabled={busy}
                className="rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              >
                {busy ? "Working…" : "Request refund"}
              </button>
            )}
          </div>
        )}
      </motion.div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
        className="mt-6 glass rounded-[2rem] p-6"
      >
        <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">
          Items{" "}
          <span className="text-slate-400 text-sm font-normal">({order.items.reduce((n, it) => n + it.quantity, 0)})</span>
        </h2>
        <div className="space-y-3">
          {order.items.map((line) => {
            const tb = typeBadge[line.product.type];
            return (
              <div key={line.product.id} className="flex items-center gap-3 rounded-2xl border border-slate-900/8 bg-white/60 p-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-gold-50">
                  <img src={line.product.image} alt={line.product.name} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-950 truncate">{line.product.name}</p>
                  <p className="text-[10px] mt-0.5">
                    <span className={`rounded-full px-1.5 py-0.5 uppercase tracking-wide ring-1 ring-inset ${tb.className}`}>{tb.label}</span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-500">
                    {line.quantity} × {money(line.unitPrice)}
                    {line.locked && <span className="ml-1 text-gold-700">locked</span>}
                  </p>
                  <p className="font-display font-semibold text-ink-950 text-sm">{money(line.lineTotal)}</p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      <div className="mt-6 grid md:grid-cols-2 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-[2rem] p-6"
        >
          <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Fulfilment</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Delivery</dt>
              <dd className="text-ink-950 font-medium">{order.delivery.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Method</dt>
              <dd className="text-ink-950 font-medium">{order.delivery.type} · {order.delivery.days} day(s)</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Payment</dt>
              <dd className="text-ink-950 font-medium">{order.payment ? `${order.payment.label} (${order.payment.maskedDetail})` : "Not yet paid"}</dd>
            </div>
            {order.discounts.length > 0 && (
              <div className="pt-2 border-t border-slate-900/10">
                <dt className="text-slate-500 text-xs uppercase tracking-wide mb-2">Discounts applied</dt>
                {order.discounts.map((d) => (
                  <dd key={d.code} className="flex justify-between text-xs mt-1">
                    <span className="text-gold-700 font-mono">{d.code}</span>
                    <span className="text-ink-950">{d.summary}</span>
                  </dd>
                ))}
              </div>
            )}
            {order.notes && (
              <div className="flex justify-between">
                <dt className="text-slate-500">Notes</dt>
                <dd className="text-ink-950 font-medium text-right">{order.notes}</dd>
              </div>
            )}
          </dl>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="glass rounded-[2rem] p-6"
        >
          <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Summary</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="text-ink-950">{money(order.breakdown.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Shipping</dt>
              <dd className="text-ink-950">{money(order.breakdown.shipping)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tax</dt>
              <dd className="text-ink-950">{money(order.breakdown.tax)}</dd>
            </div>
            {order.breakdown.customerDiscount > 0 && (
              <div className="flex justify-between text-gold-700">
                <dt>{order.customer.tier} discount</dt>
                <dd>−{money(order.breakdown.customerDiscount)}</dd>
              </div>
            )}
            {order.breakdown.promoDiscount > 0 && (
              <div className="flex justify-between text-gold-700">
                <dt>Promo discount</dt>
                <dd>−{money(order.breakdown.promoDiscount)}</dd>
              </div>
            )}
            {order.refund && (
              <div className="flex justify-between text-rose-500">
                <dt>Refunded</dt>
                <dd>−{money(order.refund.amount)}</dd>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-slate-900/10">
              <dt className="font-semibold text-ink-950">Total</dt>
              <dd className="font-display text-lg font-semibold text-gold-700">{money(order.breakdown.total)}</dd>
            </div>
          </dl>
        </motion.section>
      </div>

      {order.invoice && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mt-6 glass rounded-[2rem] p-6"
        >
          <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">Invoice</h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="rounded-2xl border border-slate-900/8 bg-white/60 px-4 py-3">
              <p className="eyebrow text-slate-400 text-[10px]">Number</p>
              <p className="font-mono text-sm text-ink-950 mt-1">{order.invoice.number}</p>
            </div>
            <div className="rounded-2xl border border-slate-900/8 bg-white/60 px-4 py-3">
              <p className="eyebrow text-slate-400 text-[10px]">Issued</p>
              <p className="text-sm text-ink-950 mt-1">
                {new Date(order.invoice.issuedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
              </p>
            </div>
            {(() => {
              const link = order.items.find((it) => typeof it.product.extra.downloadLink === "string")?.product.extra.downloadLink;
              if (typeof link !== "string") return null;
              return (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors"
                >
                  <IconDownload className="w-4 h-4" />
                  Download digital goods
                </a>
              );
            })()}
          </div>
        </motion.section>
      )}

      {order.refund && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
          className="mt-6 glass rounded-[2rem] p-6 border border-rose-400/30"
        >
          <h2 className="font-display font-semibold text-2xl text-rose-600 mb-2">Refund</h2>
          <p className="text-sm text-slate-500">
            {money(order.refund.amount)} refunded on{" "}
            {new Date(order.refund.issuedAt).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            {order.refund.reason ? ` — ${order.refund.reason}` : ""}.
          </p>
        </motion.section>
      )}

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.26 }}
        className="mt-6 glass rounded-[2rem] p-6"
      >
        <h2 className="font-display font-semibold text-2xl text-ink-950 mb-4">History</h2>
        <ol className="relative border-l border-slate-900/10 ml-2 space-y-4">
          <AnimatePresence initial={false}>
            {order.history.map((h, i) => (
              <motion.li
                key={h.at + h.status}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="ml-6 relative"
              >
                <span
                  className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full ${statusMeta[h.status].dot} ring-4 ring-[#FBF8F1]`}
                />
                <p className="text-sm text-ink-950 font-medium">{statusMeta[h.status].label}</p>
                <p className="text-xs text-slate-500">
                  {new Date(h.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      </motion.section>
    </div>
  );
}
