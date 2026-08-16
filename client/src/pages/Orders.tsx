import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";
import { StatusBadge } from "../components/StatusBadge";
import { IconBox } from "../components/icons";
import { money } from "../lib/format";

const cancollable = new Set(["CREATED", "CONFIRMED"]);
const refundable = new Set(["PAID", "PROCESSING", "SHIPPED"]);

export function Orders() {
  const { orders, customer, cancelOrder, refundOrder, notify } = useStore();
  const [busyId, setBusyId] = useBusy();

  const sorted = useMemo(
    () => [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [orders]
  );

  const doCancel = async (id: string) => {
    setBusyId(id);
    try {
      await cancelOrder(id);
      notify("info", "Order cancelled — stock has been returned to inventory.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot cancel");
    } finally {
      setBusyId(null);
    }
  };

  const doRefund = async (id: string) => {
    setBusyId(id);
    try {
      await refundOrder(id);
      notify("success", "Refund processed and payment reversed.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot refund");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <p className="eyebrow text-gold-600">Order history</p>
        <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink-950 mt-2">My orders</h1>
        <p className="text-slate-500 mt-2 text-sm">
          {customer ? `${sorted.length} order(s) for ${customer.name}` : "Sign in to see your orders"}
        </p>
      </motion.div>

      {sorted.length === 0 ? (
        <div className="mt-12 glass rounded-[2rem] p-12 text-center">
          <span className="mx-auto grid place-items-center w-16 h-16 rounded-full border border-slate-900/10 text-slate-300">
            <IconBox className="w-7 h-7" />
          </span>
          <p className="eyebrow text-gold-600 mt-6">No orders yet</p>
          <h2 className="font-display text-xl font-semibold text-ink-950 mt-2">Your history is quiet</h2>
          <p className="text-slate-500 text-sm mt-2">Place your first order and watch it travel the lifecycle.</p>
          <Link to="/" className="inline-block mt-6 rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-4">
          <AnimatePresence>
            {sorted.map((order, i) => (
              <motion.div
                key={order.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ delay: i * 0.04 }}
                className="glass rounded-[2rem] p-5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <Link to={`/orders/${order.id}`} className="flex items-center gap-3 flex-1 min-w-[200px] group">
                    <div className="w-11 h-11 rounded-2xl overflow-hidden shrink-0 bg-gold-50">
                      <img src={order.items[0]?.product.image} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="font-mono text-sm font-semibold text-ink-950 group-hover:text-gold-700 transition-colors">
                        #{order.shortId}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                        {" · "}
                        {order.items.reduce((n, it) => n + it.quantity, 0)} item(s)
                      </p>
                    </div>
                  </Link>

                  <div className="hidden md:block">
                    <StatusBadge status={order.status} />
                  </div>

                  <p className="font-display font-semibold text-ink-950 w-24 text-right">{money(order.breakdown.total)}</p>

                  <div className="flex gap-2">
                    {cancollable.has(order.status) && (
                      <button
                        onClick={() => doCancel(order.id)}
                        disabled={busyId === order.id}
                        className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                    {refundable.has(order.status) && (
                      <button
                        onClick={() => doRefund(order.id)}
                        disabled={busyId === order.id}
                        className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-rose-400/40 text-rose-600 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                      >
                        Refund
                      </button>
                    )}
                    <Link
                      to={`/orders/${order.id}`}
                      className="rounded-full px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] border border-slate-900/15 hover:border-gold-500 text-ink-950 transition-colors"
                    >
                      Details →
                    </Link>
                  </div>
                </div>

                <div className="md:hidden mt-3">
                  <StatusBadge status={order.status} />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function useBusy(): [string | null, (id: string | null) => void] {
  const [busyId, setBusyId] = useState<string | null>(null);
  return [busyId, setBusyId];
}
