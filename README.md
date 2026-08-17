# MarketPulse — E-Commerce OOP System

A full-stack **order & delivery management system** built as an Object-Oriented Programming (OOP) showcase. Products, payments, deliveries, discounts and customers are modelled as polymorphic domain objects; the order lifecycle is driven purely through methods — **the code never branches on product type or payment type**.

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Framer Motion |
| Backend  | Node.js, Express, TypeScript (`tsx` runtime) |
| Testing  | `node:test` + `tsx` (28 tests) |
| Deploy   | Docker (multi-stage), single process serves API + built SPA |

## Live demo

> **https://send-fits-pale-ethics.trycloudflare.com** — a temporary public URL served from a Cloudflare tunnel to the running app (live while the machine is on). For a permanent host, deploy the Dockerfile to Render/Railway (see *Deploy with Docker*).

## Project structure

```
e-comerce/
├── client/                  # React + Vite storefront
│   └── src/
│       ├── api/             # fetch wrapper
│       ├── components/      # Navbar, ProductCard, CartDrawer, LifecycleTimeline…
│       ├── context/         # StoreContext — cart, auth, catalog state
│       ├── pages/           # Shop, Checkout, Orders, OrderDetail, Admin
│       └── lib/format.ts    # currency helpers
├── server/
│   ├── src/
│   │   ├── domain/          # ★ the OOP core — domain entities (no Express deps)
│   │   │   ├── Product.ts          + productTypes.ts   (physical / digital / subscription)
│   │   │   ├── PaymentMethod.ts    + paymentTypes.ts   (card / transfer / wallet / store wallet)
│   │   │   ├── DeliveryMethod.ts   + deliveryTypes.ts  (standard / express / same-day)
│   │   │   ├── Discount.ts         + discountTypes.ts  (fixed / percentage / BOGO / seasonal)
│   │   │   ├── Customer.ts         + customerTypes.ts  (regular / premium / business)
│   │   │   ├── Order.ts, OrderItem.ts, OrderStatus.ts, Invoice.ts, Refund.ts
│   │   │   ├── ShoppingCart.ts, Store.ts, Address.ts, User.ts
│   │   ├── services/        # AuthService, OrderService, CheckoutService, AdminService
│   │   ├── api/             # Express routes + JSON serializers (thin layer)
│   │   └── data/            # SeedData — seeded store with demo customers
│   └── test/domain.test.ts  # 28 automated tests of the business rules
├── Dockerfile               # multi-stage build
└── package.json             # root convenience scripts
```

## The OOP principles, mapped to real code

### Encapsulation
- `PhysicalProduct` keeps stock behind a **private field** `#stock` (`productTypes.ts`). Inventory can only change through `deductStock()` / `restock()`, which **guarantee stock never goes negative**.
- `Customer.#walletBalance` changes only via `debit()` / `credit()`; a wallet can never go negative.
- Payment providers hide card numbers, CVV and balances; the API only ever exposes `getMaskedDetail()`.

### Abstraction
- `Product`, `PaymentMethod`, `DeliveryMethod` and `Discount` are abstract bases defining a **contract** (`calculatePrice()`, `processPayment()`, `getIcon()`, `calculateDiscount()`…). Consumers depend on the contract, never on concrete classes.
- `Store` is the façade for the whole domain — routes and services talk to it, not to individual objects.

### Inheritance
- `PhysicalProduct`, `DigitalProduct`, `SubscriptionProduct` **extend `Product`** and reuse shared behavior.
- `RegularCustomer`, `PremiumCustomer`, `BusinessCustomer` extend `Customer`, inheriting wallet/order logic and overriding only the discount + shipping policies.
- `StandardDelivery` / `ExpressDelivery` / `SameDayDelivery` all inherit from `DeliveryMethod`.

### Polymorphism
- **Products**: `Order.calculateSubtotal()` calls `product.calculatePrice(qty)` — a subscription bills 10 months for a yearly plan, a physical product prices per unit, and the order knows none of this.
- **Payments**: `Order.confirmAndPay()` calls `payment.processPayment(total)` then `receipt`-based `refundPayment()`. `CreditCard`, `BankTransfer`, `DigitalWallet` and the customer's own **`WalletPayment`** all plug in identically.
- **Discounts**: fixed, percentage, BOGO and seasonal discounts each apply themselves via `applyTo()`.
- **`getStock()` returns `number | null`** — physical products report inventory, digital/subscription products are a polymorphic "infinite stock" no-op.

### Relationships (composition vs aggregation)
- **Composition**: an `Order` composes `OrderItem`s — items exist only within the order and die with it.
- **Aggregation**: the `Store` aggregates `Product`s — removing a product from the store leaves the object alive; it's simply no longer listed.

### Why this matters (what we specifically avoided)
- `Order` never branches on `product.type === "subscription"` — pricing is polymorphic.
- `AdminService` works against the `Store` façade and abstract contracts, **not** `instanceof` checks per concrete type.
- There is no duck-typing workaround — a `type` string never drives behavior; the **class itself** carries the behavior.

## Order lifecycle

```
DRAFT → CONFIRMED (stock reserved) → PAID (invoice + receipt)
      → PROCESSING → SHIPPED → DELIVERED
      ↘ CANCELLED (stock + payment reversed)
      ↘ REFUNDED   (receipt credited back)
```

Rules enforced in `Order.ts`:
- Stock is reserved on confirm, restored on cancel.
- An order with no items cannot be confirmed.
- A delivered or cancelled order cannot be cancelled/shipped again.
- A payment receipt can never be refunded twice.
- The wallet payment is **credited back** to the customer on refund.

## Demo accounts

| Role     | Email                  | Password     | Perks |
|----------|------------------------|--------------|-------|
| Customer | `alice@demo.com`       | `password123` | Regular · 0% off |
| Customer | `bob@demo.com`         | `password123` | Premium · 10% off · free shipping |
| Customer | `charlotte@demo.com`   | `password123` | Business · 15% off |
| Admin    | `admin@demo.com`       | `admin123`   | Full dashboard |

> Sign in from the navbar switcher (customers) or the `/admin` login card (admin). Admin and customer sessions are independent.

## Running locally

```bash
# 1. install everything
npm run install:all

# 2. run API + storefront with hot reload
npm run dev          # server → :4000, client → :5173

# 3. verify
npm run typecheck    # server tsc --noEmit
npm test             # 38 business-rule + security tests
npm run build        # type-safe production build of the client
```

Then open http://localhost:5173 (dev) or serve `client/dist` via the API at http://localhost:4000 after a production build.

## Security hardening

What is enforced out of the box:

- **Passwords are hashed with salted `crypto.scrypt`** (OWASP-listed cost parameters, `N=16384 r=8 p=1`). The hash format is self-describing (`scrypt$N$r$p$salt$hash`) so parameters can be raised later without breaking existing hashes. The raw password never leaves the `User` object.
- **Session tokens expire.** Opaque random tokens (revocable server-side) with a TTL — **24h for customers, 2h for admins**. Expired sessions are rejected on every request and swept periodically. No JWT dependency needed; expiry is configurable in `AuthService` (see `SessionConfig`).
- **Role guard on every `/admin` route** — a customer token gets 403, no token gets 401.
- **Rate limiting on credential endpoints** (`/api/auth/login`, `/register`, `/demo`) — 50 attempts / 10 min per IP (in-memory sliding window, `RateLimiter`). Returns `429` + `Retry-After`.
- **CORS allowlist** — only explicitly listed origins (default `http://localhost:5173`, `http://127.0.0.1:5173`); disallowed origins are rejected. In production the API and SPA share an origin, so CORS is moot.
- **Security headers** — `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.

### Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `4000` | HTTP port |
| `CLIENT_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated CORS allowlist |
| `AUTH_CUSTOMER_TTL_MS` / `AUTH_ADMIN_TTL_MS` | `86400000` / `7200000` | Session lifetimes (configurable in code) |

Production hardening still expected outside this codebase: **HTTPS/TLS** (reverse proxy), **password policy + bcrypt cost tuning**, and for multi-replica deploys a **shared rate-limit/session store** (e.g. Redis) instead of the in-memory implementations.

## Production build (single process)

```bash
npm run build        # builds client → client/dist
npm start            # server serves the SPA from client/dist AND the /api
```

## Deploy with Docker

```bash
# build (multi-stage: client build → server deps → slim runtime)
docker build -t marketpulse .

# run — one process serves API + storefront
docker run -p 4000:4000 marketpulse
```

Open http://localhost:4000. Set `PORT` via `-e PORT=8080` to change the port. The container ships the compiled SPA inside the server image, so no separate static host is needed.

## API surface (excerpt)

| Method | Endpoint | Notes |
|--------|----------|-------|
| GET | `/api/products` · `/api/delivery-methods` · `/api/discounts` | catalog (public) |
| GET | `/api/payment-methods` | store methods + your wallet when signed in |
| POST | `/api/auth/login` · `/api/auth/me` | customer session |
| POST | `/api/auth/admin/login` | admin session |
| GET/POST | `/api/cart` · `/api/cart/items` | cart CRUD |
| POST | `/api/checkout/confirm` · `/api/checkout/confirm-and-pay` | checkout |
| GET/POST | `/api/orders` · `/api/orders/:id/pay` | orders & payment |
| GET | `/api/admin/orders` · `/api/admin/customers` · `/api/admin/products/:id/restock` | admin (role-guarded) |

All `/admin` routes require an admin token (via `AuthService` + the role guard in `routes.ts`).

---

Built as an OOP teaching project — every domain rule is proven by the tests in `server/test/domain.test.ts`.
