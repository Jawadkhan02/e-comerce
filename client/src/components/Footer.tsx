import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="bg-ink-950 text-gold-100 mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 md:grid-cols-3 md:items-start">
          <div>
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="grid place-items-center w-8 h-8 rounded-full border border-gold-500/50 text-gold-300 font-display text-lg">
                N
              </span>
              <span className="font-display text-2xl font-semibold tracking-wide">
                Market<span className="italic text-gold-400">Pulse</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-gold-100/60">
              Considered commerce, engineered as an object-oriented system —
              every order flows through a real lifecycle with stock, pricing and
              refund rules.
            </p>
          </div>

          <nav className="flex flex-col gap-3 text-sm">
            <span className="text-[10px] uppercase tracking-[0.28em] text-gold-500">Navigate</span>
            <Link to="/" className="text-gold-100/70 hover:text-gold-300 transition-colors">Shop</Link>
            <Link to="/orders" className="text-gold-100/70 hover:text-gold-300 transition-colors">Orders</Link>
            <Link to="/admin" className="text-gold-100/70 hover:text-gold-300 transition-colors">Admin</Link>
          </nav>

          <div className="flex flex-col gap-3 text-sm">
            <span className="text-[10px] uppercase tracking-[0.28em] text-gold-500">The System</span>
            <span className="text-gold-100/70">Encapsulation · Abstraction</span>
            <span className="text-gold-100/70">Inheritance · Polymorphism</span>
            <span className="text-gold-100/60 text-xs">TypeScript · React · Express · PostgreSQL</span>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-gold-500/15 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gold-100/40">
            © {new Date().getFullYear()} MarketPulse — an OOP e-commerce showcase.
          </p>
          <p className="text-xs text-gold-100/40">Demo accounts: alice@ · bob@ · charlotte@demo.com</p>
        </div>
      </div>
    </footer>
  );
}
