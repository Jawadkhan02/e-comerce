import { Store } from "../domain/Store.js";
import { Customer } from "../domain/Customer.js";
import { Admin } from "../domain/User.js";
import { RegularCustomer, PremiumCustomer, BusinessCustomer } from "../domain/customerTypes.js";

export type CustomerTier = "regular" | "premium" | "business";

export interface SessionConfig {
  /** How long a customer token stays valid (default 24h). */
  customerTtlMs?: number;
  /** How long an admin token stays valid (default 2h). */
  adminTtlMs?: number;
  /** Injectable clock for tests. */
  now?: () => number;
}

interface Session {
  token: string;
  userId: string;
  role: "customer" | "admin";
  expiresAt: number;
}

const DEFAULT_CUSTOMER_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_ADMIN_TTL_MS = 2 * 60 * 60 * 1000;

/** Reads a positive-integer env var, or undefined when unset/invalid. */
function envIntMs(name: string): number | undefined {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 ? raw : undefined;
}

/**
 * AuthService — registration, login and session handling.
 * The service never sees or returns passwords; it only receives the
 * authentication verdict from the User object (`verifyPassword`).
 *
 * Sessions are opaque random tokens (revocable server-side) with a TTL —
 * admins get a shorter window than customers. Expired sessions are rejected
 * on every `authenticate()` call and swept periodically.
 */
export class AuthService {
  readonly #store: Store;
  readonly #sessions = new Map<string, Session>();
  readonly #customerTtlMs: number;
  readonly #adminTtlMs: number;
  readonly #now: () => number;
  readonly #cleanup: NodeJS.Timeout;

  constructor(store: Store, config: SessionConfig = {}) {
    this.#store = store;
    this.#customerTtlMs = config.customerTtlMs ?? envIntMs("AUTH_CUSTOMER_TTL_MS") ?? DEFAULT_CUSTOMER_TTL_MS;
    this.#adminTtlMs = config.adminTtlMs ?? envIntMs("AUTH_ADMIN_TTL_MS") ?? DEFAULT_ADMIN_TTL_MS;
    this.#now = config.now ?? (() => Date.now());
    this.#cleanup = setInterval(() => this.#sweepExpired(), 10 * 60 * 1000);
    this.#cleanup.unref();
  }

  registerCustomer(
    name: string,
    email: string,
    password: string,
    tier: CustomerTier,
    initialBalance = 500
  ): { token: string; customer: Customer } {
    if (this.#store.findCustomerByEmail(email)) {
      throw new Error("An account with this email already exists.");
    }
    let customer: Customer;
    switch (tier) {
      case "premium":
        customer = new PremiumCustomer(name, email, password, initialBalance);
        break;
      case "business":
        customer = new BusinessCustomer(name, email, password, initialBalance);
        break;
      default:
        customer = new RegularCustomer(name, email, password, initialBalance);
    }
    this.#store.registerCustomer(customer);
    return { token: this.#createSession(customer.id, "customer").token, customer };
  }

  registerAdmin(name: string, email: string, password: string): Admin {
    const admin = new Admin(name, email, password);
    this.#store.registerAdmin(admin);
    return admin;
  }

  login(email: string, password: string): { token: string; userId: string; expiresIn: number } {
    const customer = this.#store.findCustomerByEmail(email);
    if (customer && customer.verifyPassword(password)) {
      return { ...this.#createSession(customer.id, "customer"), userId: customer.id };
    }
    const admin = this.#store.findAdminByEmail(email);
    if (admin && admin.verifyPassword(password)) {
      return { ...this.#createSession(admin.id, "admin"), userId: admin.id };
    }
    throw new Error("Invalid email or password.");
  }

  /** Demo convenience — swaps to a seeded account without a password. */
  demoLogin(email: string): { token: string; userId: string; expiresIn: number } {
    const customer = this.#store.findCustomerByEmail(email);
    if (customer) return { ...this.#createSession(customer.id, "customer"), userId: customer.id };
    const admin = this.#store.findAdminByEmail(email);
    if (admin) return { ...this.#createSession(admin.id, "admin"), userId: admin.id };
    throw new Error("Unknown demo account.");
  }

  authenticate(token: string): Customer | Admin | null {
    const session = this.#sessions.get(token);
    if (!session) return null;
    if (this.#now() >= session.expiresAt) {
      this.#sessions.delete(token);
      return null;
    }
    return this.#store.findCustomer(session.userId) ?? this.#store.findAdmin(session.userId) ?? null;
  }

  logout(token: string): void {
    this.#sessions.delete(token);
  }

  /** TTL (seconds) of the token, for clients that want to show expiry. */
  getTokenTtlMs(role: Session["role"]): number {
    return role === "admin" ? this.#adminTtlMs : this.#customerTtlMs;
  }

  #sweepExpired(): void {
    const now = this.#now();
    for (const [token, session] of this.#sessions) {
      if (now >= session.expiresAt) this.#sessions.delete(token);
    }
  }

  #createSession(userId: string, role: Session["role"]): { token: string; expiresIn: number } {
    const ttlMs = this.getTokenTtlMs(role);
    const token = crypto.randomUUID();
    this.#sessions.set(token, { token, userId, role, expiresAt: this.#now() + ttlMs });
    return { token, expiresIn: Math.round(ttlMs / 1000) };
  }
}
