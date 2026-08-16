import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";

const kindStyles = {
  success: "border-emerald-400/50 bg-emerald-50 text-emerald-800",
  error: "border-rose-300 bg-rose-50 text-rose-700",
  info: "border-sky-300 bg-sky-50 text-sky-800",
};

const kindIcon = { success: "✓", error: "✕", info: "ℹ" };

export function ToastHost() {
  const { toasts, dismissToast } = useStore();
  return (
    <div className="fixed top-20 right-4 z-[80] flex flex-col gap-2 w-[min(92vw,360px)]">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            initial={{ opacity: 0, x: 60, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
            onClick={() => dismissToast(t.id)}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left shadow-lg shadow-emerald-900/10 ${kindStyles[t.kind]}`}
          >
            <span className="mt-0.5 text-sm font-bold">{kindIcon[t.kind]}</span>
            <span className="text-sm leading-snug">{t.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
