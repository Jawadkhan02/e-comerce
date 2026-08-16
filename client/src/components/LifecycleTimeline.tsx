import { motion } from "framer-motion";
import { flow, statusMeta } from "../lib/format";
import type { OrderStatus } from "../types";

/**
 * Visualises the order lifecycle. Steps in the happy path light up as the
 * order moves forward; terminal states (cancelled/refunded) branch off.
 */
export function LifecycleTimeline({ status }: { status: OrderStatus }) {
  const terminal = status === "CANCELLED" || status === "REFUNDED";
  const currentIdx = flow.indexOf(status);

  return (
    <div className="w-full">
      <div className="flex items-center gap-1">
        {flow.map((step, i) => {
          const reached = !terminal && i <= currentIdx;
          const active = !terminal && i === currentIdx;
          const meta = statusMeta[step];
          return (
            <div key={step} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <motion.div
                  animate={{
                    scale: active ? [1, 1.25, 1] : 1,
                  }}
                  transition={{ duration: 0.6, repeat: active ? Infinity : 0, repeatDelay: 1.2 }}
                  className={`w-5 h-5 rounded-full grid place-items-center text-[9px] font-bold transition-all ${
                    reached
                      ? `${meta.color} text-[#FBF8F1] shadow-glow-sm`
                      : "bg-white/50 text-slate-500 border border-slate-900/10"
                  }`}
                >
                  {reached ? "✓" : i + 1}
                </motion.div>
                <span
                  className={`hidden sm:block text-[10px] font-medium uppercase tracking-wide ${
                    reached ? "text-emerald-950" : "text-slate-500"
                  }`}
                >
                  {meta.label}
                </span>
              </div>
              {i < flow.length - 1 && (
                <div className="flex-1 h-0.5 mx-1 mb-0 rounded-full overflow-hidden bg-slate-900/10">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: reached && !terminal ? "100%" : "0%" }}
                    className={`h-full ${i < currentIdx ? statusMeta[step].color : "bg-gold-300"}`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {terminal && (
        <div className="mt-3 text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-rose-500">
            ✕ {statusMeta[status].label}
          </span>
        </div>
      )}
    </div>
  );
}
