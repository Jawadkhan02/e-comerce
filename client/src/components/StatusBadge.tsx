import { motion } from "framer-motion";
import { statusMeta } from "../lib/format";
import type { OrderStatus } from "../types";

export function StatusBadge({ status, size = "md" }: { status: OrderStatus; size?: "sm" | "md" }) {
  const meta = statusMeta[status];
  const pad = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs";
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold uppercase tracking-wide ${pad} ${meta.color} text-emerald-950 ring-1 ring-inset ${meta.ring} shadow-sm`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot} animate-pulse`} />
      {meta.label}
    </motion.span>
  );
}
