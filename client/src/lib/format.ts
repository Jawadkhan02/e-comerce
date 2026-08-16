export const money = (n: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export const statusMeta: Record<
  string,
  { label: string; color: string; dot: string; ring: string }
> = {
  CREATED: { label: "Created", color: "bg-slate-500", dot: "bg-slate-400", ring: "ring-slate-500/30" },
  CONFIRMED: { label: "Confirmed", color: "bg-sky-700", dot: "bg-sky-600", ring: "ring-sky-600/30" },
  PAID: { label: "Paid", color: "bg-gold-600", dot: "bg-gold-500", ring: "ring-gold-500/40" },
  PROCESSING: { label: "Processing", color: "bg-amber-600", dot: "bg-amber-500", ring: "ring-amber-500/40" },
  SHIPPED: { label: "Shipped", color: "bg-sky-800", dot: "bg-sky-600", ring: "ring-sky-700/30" },
  DELIVERED: { label: "Delivered", color: "bg-gold-500", dot: "bg-gold-400", ring: "ring-gold-500/40" },
  CANCELLED: { label: "Cancelled", color: "bg-rose-500", dot: "bg-rose-400", ring: "ring-rose-500/30" },
  REFUNDED: { label: "Refunded", color: "bg-rose-700", dot: "bg-rose-500", ring: "ring-rose-600/30" },
};

export const flow = ["CREATED", "CONFIRMED", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

export const typeBadge: Record<string, { label: string; className: string }> = {
  physical: { label: "Physical", className: "bg-sky-500/15 text-sky-800 ring-sky-500/30" },
  digital: { label: "Digital", className: "bg-gold-500/15 text-gold-700 ring-gold-500/30" },
  subscription: { label: "Subscription", className: "bg-violet-500/10 text-violet-800 ring-violet-500/25" },
};

export const categoryLabel: Record<string, string> = {
  electronics: "Electronics",
  fashion: "Fashion",
  home: "Home & Living",
  media: "Media",
  software: "Software",
  wellness: "Wellness",
};
