import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/ProductCard";
import type { Category } from "../types";

const categories: { key: Category | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "electronics", label: "Electronics" },
  { key: "fashion", label: "Fashion" },
  { key: "home", label: "Home" },
  { key: "media", label: "Media" },
  { key: "software", label: "Software" },
  { key: "wellness", label: "Wellness" },
];

const heroTiles = [
  {
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80",
    size: 142,
  },
  {
    img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
    size: 142,
  },
  {
    img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80",
    size: 142,
  },
  {
    img: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80",
    size: 142,
  },
  {
    img: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=400&q=80",
    size: 142,
  },
];

const ORBIT_RADIUS = 182;
const ORBIT_DURATION = 42;

/** Samples a circular path into (x, y) keyframes that loop seamlessly. */
function orbitKeyframes(radius: number, phase: number) {
  const n = 48;
  const kx: number[] = [];
  const ky: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((i / n) * Math.PI * 2) + phase * Math.PI * 2;
    kx.push(Math.cos(t) * radius);
    ky.push(Math.sin(t) * radius);
  }
  return { kx, ky };
}

const pillars = [
  {
    numeral: "I",
    title: "Encapsulation",
    body: "Order status, items, wallet balance and stock are private. State only changes through operations that enforce the business rules.",
  },
  {
    numeral: "II",
    title: "Abstraction",
    body: "PaymentMethod, DeliveryMethod, Product and Discount define contracts without prescribing how each one behaves.",
  },
  {
    numeral: "III",
    title: "Inheritance",
    body: "Regular / Premium / Business customers, physical / digital / subscription products and three delivery tiers share common behaviour.",
  },
  {
    numeral: "IV",
    title: "Polymorphism",
    body: "The order calls product.calculatePrice(), payment.processPayment() and delivery.calculateShippingCost() — never an if/else on type.",
  },
];

export function Shop() {
  const { products, customer } = useStore();
  const [filter, setFilter] = useState<Category | "all">("all");

  const filtered = useMemo(
    () => (filter === "all" ? products : products.filter((p) => p.category === filter)),
    [products, filter]
  );

  return (
    <div className="pt-16">
      {/* ---------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 pb-24 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 text-gold-600"
            >
              <span className="h-px w-10 bg-gold-500/60" />
              <span className="eyebrow">Object-oriented commerce · Est. 2026</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="mt-6 font-display text-5xl sm:text-6xl lg:text-[5.25rem] font-medium leading-[1.02] tracking-tight text-ink-950"
            >
              Considered goods,
              <br />
              <span className="italic font-semibold text-gradient">delivered with intention.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16 }}
              className="mt-7 max-w-lg text-slate-500 text-lg font-light leading-relaxed"
            >
              Every order travels through a real state machine — with pricing rules,
              member tiers, delivery options and refunds — powered by polymorphic
              domain objects rather than{" "}
              <code className="rounded bg-gold-500/10 px-1.5 py-0.5 text-sm text-gold-600">if&nbsp;(type === ...)</code>{" "}
              checks.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
              className="mt-10 flex flex-wrap gap-4"
            >
              <a
                href="#catalogue"
                className="rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-100 bg-ink-950 hover:bg-gold-600 transition-colors"
              >
                Explore the collection
              </a>
              <a
                href="#how"
                className="rounded-full px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-950 border border-slate-900/15 hover:border-gold-500 transition-colors"
              >
                How the system works
              </a>
            </motion.div>

            {customer && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.32 }}
                className="mt-10 flex items-center gap-4 rounded-full border border-slate-900/10 bg-white/60 pl-1.5 pr-6 py-1.5 w-fit"
              >
                <span className="grid place-items-center w-9 h-9 rounded-full bg-gold-400 text-sm font-bold text-ink-950">
                  {customer.name.slice(0, 1)}
                </span>
                <div>
                  <p className="font-display text-base font-semibold text-ink-950 leading-none">{customer.name}</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {customer.tier} member · {customer.discountPercent}% discount
                    {customer.tier === "Premium" && " · free shipping"}
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* orbiting product still-life */}
          <div className="relative h-[280px] sm:h-[380px] md:h-[560px] select-none w-full flex items-center justify-center">
            <div className="relative w-[600px] h-[600px] origin-center scale-[0.45] sm:scale-[0.65] md:scale-[0.92] xl:scale-100">
              <div className="absolute inset-0 grid place-items-center">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
                  className="w-[400px] h-[400px] rounded-full bg-gradient-to-tr from-gold-500/12 via-gold-300/10 to-gold-500/12 blur-2xl"
                />
                <div className="absolute rounded-full border border-gold-500/20 w-[364px] h-[364px]" />
              </div>

              {heroTiles.map((tile, i) => {
                const phase = i / heroTiles.length;
                const { kx, ky } = orbitKeyframes(ORBIT_RADIUS, phase);
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + i * 0.08, type: "spring", stiffness: 180, damping: 16 }}
                    className="absolute left-1/2 top-1/2"
                    style={{ width: tile.size, height: tile.size, marginLeft: -tile.size / 2, marginTop: -tile.size / 2, zIndex: 20 + i }}
                  >
                    <motion.div
                      animate={{ x: kx, y: ky }}
                      transition={{ duration: ORBIT_DURATION, repeat: Infinity, ease: "linear" }}
                      className="w-full h-full"
                    >
                      <div className="relative w-full h-full overflow-hidden rounded-2xl shadow-[0_30px_60px_-28px_rgba(23,19,12,0.5)] border border-white/50 card-shine">
                        <img src={tile.img} alt="" loading="lazy" className="w-full h-full object-cover" />
                      </div>
                    </motion.div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ catalogue */}
      <section id="catalogue" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-slate-900/10 pb-6 mb-10">
          <AnimatePresence>
            {categories.map((c) => {
              const active = filter === c.key;
              return (
                <motion.button
                  key={c.key}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setFilter(c.key)}
                  className={`text-[11px] font-semibold uppercase tracking-[0.22em] pb-1 border-b transition-colors ${
                    active ? "border-gold-500 text-ink-950" : "border-transparent text-slate-400 hover:text-ink-950"
                  }`}
                >
                  {c.label}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-8 gap-y-12">
          <AnimatePresence mode="popLayout">
            {filtered.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* ------------------------------------------------- how it works */}
      <section id="how" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
        <div className="flex items-center justify-center gap-3 text-gold-600 mb-3">
          <span className="h-px w-10 bg-gold-500/60" />
          <span className="eyebrow">The architecture</span>
          <span className="h-px w-10 bg-gold-500/60" />
        </div>
        <h2 className="font-display text-4xl sm:text-5xl font-medium text-ink-950 text-center">
          Four pillars, <span className="italic text-gradient">one system</span>
        </h2>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-900/10 rounded-2xl overflow-hidden border border-slate-900/10">
          {pillars.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: i * 0.08 }}
              className="bg-[#FBF8F1] p-8"
            >
              <span className="font-display text-3xl italic text-gold-500">{p.numeral}</span>
              <h3 className="font-display font-semibold text-2xl text-ink-950 mt-3">{p.title}</h3>
              <p className="mt-3 text-sm text-slate-500 leading-relaxed font-light">{p.body}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
