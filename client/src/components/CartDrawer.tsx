import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { money } from "../lib/format";
import { AnimatedNumber } from "./AnimatedNumber";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart, clearCart, notify } = useStore();
  const navigate = useNavigate();
  const open = cartOpen && Boolean(cart && cart.lines.length > 0);

  const changeQty = async (productId: string, qty: number, name: string) => {
    try {
      await updateCartQty(productId, qty);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Cannot update quantity.");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-ink-950/40 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        />
      )}
      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="fixed top-0 right-0 bottom-0 z-[65] w-[min(92vw,420px)] bg-[#FBF8F1] border-l border-slate-900/10 shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-900/10">
              <h2 className="font-display text-2xl font-semibold text-ink-950">
                Your cart{" "}
                <span className="text-slate-400 text-sm font-normal">({cart?.totalQuantity ?? 0})</span>
              </h2>
              <button
                onClick={() => {
                  clearCart();
                  setCartOpen(false);
                }}
                className="text-[10px] uppercase tracking-[0.2em] text-slate-400 hover:text-rose-600 transition-colors"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin px-6 py-5 space-y-4">
              <AnimatePresence>
                {cart?.lines.map((line) => (
                  <motion.div
                    key={line.product.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 60 }}
                    className="flex gap-4 items-center rounded-xl border border-slate-900/8 bg-white/60 p-3"
                  >
                    <div
                      className="w-14 h-14 rounded-lg shrink-0 bg-gold-50 bg-cover bg-center"
                      style={{ backgroundImage: `url(${line.product.image})` }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base font-semibold text-ink-950 truncate">{line.product.name}</p>
                      <p className="text-xs text-slate-400">{money(line.product.basePrice)} each</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button
                          onClick={() => changeQty(line.product.id, line.quantity - 1, line.product.name)}
                          className="w-6 h-6 rounded-md border border-slate-900/10 hover:border-gold-500 text-sm transition-colors"
                        >
                          −
                        </button>
                        <span className="w-6 text-center text-sm font-medium">{line.quantity}</span>
                        <button
                          onClick={() => changeQty(line.product.id, line.quantity + 1, line.product.name)}
                          className="w-6 h-6 rounded-md border border-slate-900/10 hover:border-gold-500 text-sm transition-colors"
                        >
                          +
                        </button>
                        <button
                          onClick={() => removeFromCart(line.product.id)}
                          className="ml-auto text-xs text-slate-400 hover:text-rose-600"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-display text-lg font-semibold text-gold-600">
                      <AnimatedNumber value={line.lineTotal} />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <div className="border-t border-slate-900/10 px-6 py-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="uppercase tracking-[0.2em] text-[11px] text-slate-400">Subtotal</span>
                <span className="font-display text-2xl font-semibold text-ink-950">
                  <AnimatedNumber value={cart?.subtotal ?? 0} />
                </span>
              </div>
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate("/checkout");
                }}
                className="w-full rounded-full py-3.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-all active:scale-[0.98]"
              >
                Proceed to checkout →
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </AnimatePresence>
  );
}
