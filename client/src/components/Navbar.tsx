import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "../context/StoreContext";
import { money } from "../lib/format";

const demoAccounts = [
  { label: "Alice Johnson", sub: "Regular · 0% off", email: "alice@demo.com", color: "bg-gold-200 text-ink-950" },
  { label: "Bob Martinez", sub: "Premium · 10% off · free shipping", email: "bob@demo.com", color: "bg-gold-400 text-ink-950" },
  { label: "Charlotte Reed", sub: "Business · 15% off", email: "charlotte@demo.com", color: "bg-gold-500 text-ink-950" },
];

const navLinks = [
  { to: "/", label: "Shop" },
  { to: "/orders", label: "Orders" },
  { to: "/admin", label: "Admin" },
];

export function Navbar() {
  const { customer, admin, cart, login, logout, notify, setCartOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) setSwitcherOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const switchAccount = async (email: string) => {
    setSwitcherOpen(false);
    setMenuOpen(false);
    try {
      await login(email);
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "Login failed");
    }
  };

  const cartCount = cart?.totalQuantity ?? 0;

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 26 }}
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 border-b ${
        scrolled
          ? "bg-gold-100/95 backdrop-blur-xl shadow-[0_10px_40px_-24px_rgba(58,47,27,0.4)] border-slate-900/10"
          : "bg-gold-100/85 backdrop-blur-md border-transparent"
      }`}
    >
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 h-16 lg:h-[4.5rem]">
        <Link to="/" className="flex items-center gap-2 sm:gap-3 group">
          <span className="grid place-items-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-gold-500/50 bg-ink-950 text-gold-300 font-display text-base sm:text-lg group-hover:border-gold-400 transition-colors">
            M
          </span>
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-wide">
            Market<span className="text-gradient italic">Pulse</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-12">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-[11px] font-semibold uppercase tracking-[0.22em] pb-1 border-b transition-colors ${
                  isActive
                    ? "border-gold-500 text-ink-950"
                    : "border-transparent text-slate-500 hover:text-ink-950"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {admin && (
            <span className="hidden lg:inline-flex items-center gap-2 rounded-full border border-gold-500/60 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-gold-600">
              <span className="w-1 h-1 rounded-full bg-gold-500 animate-pulse" />
              Admin
            </span>
          )}
          {customer && !admin && (
            <div className="hidden lg:flex flex-col items-end mr-1">
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={customer.walletBalance}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-display text-sm italic text-gold-600"
                >
                  {money(customer.walletBalance)}
                </motion.span>
              </AnimatePresence>
              <span className="text-[9px] uppercase tracking-[0.22em] text-slate-400">Wallet</span>
            </div>
          )}

          <div className="relative" ref={switcherRef}>
            <button
              onClick={() => setSwitcherOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full border border-slate-900/10 bg-white/60 px-2.5 py-1.5 text-sm hover:border-gold-500/60 transition-colors"
              aria-label="Switch account"
            >
              <span
                className={`grid place-items-center w-6 h-6 rounded-full text-[10px] font-bold ${
                  admin
                    ? "bg-ink-950 text-gold-300"
                    : customer
                      ? `bg-gold-400 text-ink-950`
                      : "bg-slate-200 text-slate-600"
                }`}
              >
                {admin ? "A" : customer ? customer.name.slice(0, 1) : "G"}
              </span>
              <span className="hidden sm:block max-w-[110px] truncate text-[13px] text-slate-700">
                {admin ? "Admin" : customer ? customer.name.split(" ")[0] : "Guest"}
              </span>
              <motion.span animate={{ rotate: switcherOpen ? 180 : 0 }} className="text-xs text-slate-400">
                ▾
              </motion.span>
            </button>
            <AnimatePresence>
              {switcherOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] glass rounded-2xl p-2 shadow-2xl"
                >
                  {admin && (
                    <div className="px-3 pt-1.5 pb-2">
                      <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500">Signed in as</p>
                      <p className="text-sm font-semibold text-ink-950 truncate">{admin.name}</p>
                      <p className="text-xs text-slate-500 truncate">{admin.email}</p>
                    </div>
                  )}
                  {!admin && (
                    <p className="px-3 pt-1.5 pb-2 text-[10px] uppercase tracking-[0.22em] text-slate-500">
                      Switch customer
                    </p>
                  )}
                  {demoAccounts.map((a) => {
                    const active = customer?.email === a.email;
                    return (
                      <button
                        key={a.email}
                        onClick={() => switchAccount(a.email)}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-gold-500/10" : "hover:bg-gold-500/5"
                        }`}
                      >
                        <span className={`grid place-items-center w-8 h-8 rounded-full text-sm font-bold ${a.color}`}>
                          {a.label.slice(0, 1)}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-ink-950 truncate">{a.label}</span>
                          <span className="block text-xs text-slate-500 truncate">{a.sub}</span>
                        </span>
                        {active && <span className="ml-auto text-gold-600">✓</span>}
                      </button>
                    );
                  })}
                  {(customer || admin) && (
                    <button
                      onClick={() => {
                        setSwitcherOpen(false);
                        setMenuOpen(false);
                        logout();
                      }}
                      className="mt-1 w-full rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-500/10 text-left"
                    >
                      Sign out
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => setCartOpen(true)}
            className="relative grid place-items-center w-9 h-9 rounded-full border border-slate-900/10 bg-white/60 hover:border-gold-500/60 transition-colors"
            aria-label="Open cart"
          >
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 7h12l-1.2 12a1 1 0 0 1-1 .9H8.2a1 1 0 0 1-1-.9L6 7Z" />
              <path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 18 }}
                className="absolute -top-0.5 -right-0.5 grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-ink-950 text-[10px] font-bold text-gold-300"
              >
                {cartCount}
              </motion.span>
            )}
          </button>

          {/* mobile menu toggle */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="md:hidden grid place-items-center w-9 h-9 rounded-full border border-slate-900/10 bg-white/60 hover:border-gold-500/60 transition-colors"
            aria-label="Toggle menu"
          >
            <div className="flex flex-col gap-[5px] w-[16px]">
              <motion.span animate={{ rotate: menuOpen ? 45 : 0, y: menuOpen ? 3.5 : 0 }} className="block h-[1.5px] w-full bg-ink-950 rounded-full" />
              <motion.span animate={{ opacity: menuOpen ? 0 : 1 }} className="block h-[1.5px] w-full bg-ink-950 rounded-full" />
              <motion.span animate={{ rotate: menuOpen ? -45 : 0, y: menuOpen ? -3.5 : 0 }} className="block h-[1.5px] w-full bg-ink-950 rounded-full" />
            </div>
          </button>
        </div>
      </nav>

      {/* mobile menu panel */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden border-t border-slate-900/10 bg-gold-100/95 backdrop-blur-xl"
          >
            <div className="px-4 sm:px-6 py-4 space-y-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `block rounded-xl px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.22em] transition-colors ${
                      isActive ? "bg-gold-500/10 text-ink-950" : "text-slate-600 hover:bg-gold-500/5 hover:text-ink-950"
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              {customer && !admin && (
                <div className="flex items-center justify-between rounded-xl px-4 py-3 mt-1">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-slate-400">Wallet balance</span>
                  <span className="font-display text-base italic text-gold-600">{money(customer.walletBalance)}</span>
                </div>
              )}
              {admin && (
                <div className="flex items-center justify-between rounded-xl px-4 py-3 mt-1">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-slate-400">Signed in as</span>
                  <span className="text-sm font-semibold text-ink-950 truncate">{admin.name}</span>
                </div>
              )}

              <p className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-[0.22em] text-slate-400">Switch customer</p>
              {demoAccounts.map((a) => {
                const active = customer?.email === a.email;
                return (
                  <button
                    key={a.email}
                    onClick={() => switchAccount(a.email)}
                    className={`w-full flex items-center gap-3 rounded-xl px-4 py-2.5 text-left transition-colors ${
                      active ? "bg-gold-500/10" : "hover:bg-gold-500/5"
                    }`}
                  >
                    <span className={`grid place-items-center w-8 h-8 rounded-full text-sm font-bold ${a.color}`}>
                      {a.label.slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink-950 truncate">{a.label}</span>
                      <span className="block text-xs text-slate-500 truncate">{a.sub}</span>
                    </span>
                    {active && <span className="ml-auto text-gold-600">✓</span>}
                  </button>
                );
              })}

              {(customer || admin) && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="mt-1 w-full rounded-xl px-4 py-3 text-left text-sm text-rose-600 hover:bg-rose-500/10"
                >
                  Sign out
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
