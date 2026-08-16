import { motion } from "framer-motion";
import type { Product } from "../types";
import { money, typeBadge, categoryLabel } from "../lib/format";
import { useStore } from "../context/StoreContext";

export function ProductCard({ product, index }: { product: Product; index: number }) {
  const { addToCart, notify } = useStore();
  const type = typeBadge[product.type];
  const outOfStock = product.stock === 0;

  const handleAdd = async () => {
    if (!product || outOfStock) return;
    try {
      await addToCart(product.id, 1);
      notify("success", `${product.name} added to cart`);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Could not add to cart");
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.4, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      className="group relative rounded-2xl bg-white/70 border border-slate-900/8 overflow-hidden flex flex-col shadow-[0_10px_40px_-18px_rgba(58,47,27,0.25)]"
    >
      <div
        className="relative aspect-[4/3] overflow-hidden bg-gold-50 bg-cover bg-center"
        style={{ backgroundImage: `url(${product.image})` }}
      >
        <motion.img
          src={product.image}
          alt={product.name}
          loading="lazy"
          initial={{ scale: 1.04 }}
          whileHover={{ scale: 1.1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/25 via-transparent to-transparent opacity-70" />
        <span className="absolute top-3 left-3">
          <span className="rounded-full bg-white/85 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-950">
            {type.label}
          </span>
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-ink-950/55 backdrop-blur px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-gold-100">
          {categoryLabel[product.category]}
        </span>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-display font-semibold text-xl text-ink-950 leading-snug line-clamp-1">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-slate-500 line-clamp-2 flex-1 font-light leading-relaxed">{product.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] text-slate-400 uppercase tracking-wider">
          {Object.entries(product.extra)
            .filter(([k]) => !["downloadLink"].includes(k))
            .slice(0, 3)
            .map(([k, v]) => (
              <span key={k} className="rounded-md bg-slate-900/4 px-1.5 py-0.5">
                {k}: {String(v)}
              </span>
            ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-900/8 pt-4">
          <div>
            <p className="font-display text-2xl font-semibold text-gold-600">{money(product.basePrice)}</p>
            <p className={`text-[10px] font-medium uppercase tracking-[0.18em] ${outOfStock ? "text-rose-500" : "text-slate-400"}`}>
              {outOfStock ? "Out of stock" : product.stock === null ? "Always available" : `${product.stock} in stock`}
            </p>
          </div>
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={handleAdd}
            disabled={outOfStock}
            className="rounded-full px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-100 bg-ink-950 hover:bg-gold-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            {outOfStock ? "Sold out" : "Add to cart"}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
