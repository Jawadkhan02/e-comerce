import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";
import { buildSeedStore } from "./data/SeedData.js";
import { buildRouter, ApiError } from "./api/routes.js";
import { AuthService } from "./services/AuthService.js";
import { RateLimiter } from "./services/RateLimiter.js";
import { Store } from "./domain/Store.js";
import { Admin } from "./domain/User.js";
import { StorePersistence } from "./persistence/StorePersistence.js";

const PORT = Number(process.env.PORT ?? 4000);

/**
 * Boot the domain store. With DATABASE_URL set the store is persisted to
 * PostgreSQL (seed once, hydrate afterwards); without it the demo runs fully
 * in memory so the server works anywhere with zero setup.
 */
async function bootStore(): Promise<{ store: Store; persistence: StorePersistence | null }> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    const { store } = buildSeedStore();
    store.registerAdmin(new Admin("Demo Admin", "admin@demo.com", "admin123"));
    return { store, persistence: null };
  }
  const ssl = /localhost|127\.0\.0\.1/.test(databaseUrl) ? undefined : { rejectUnauthorized: false };
  const persistence = new StorePersistence(new Pool({ connectionString: databaseUrl, ssl }));
  await persistence.init();
  if (await persistence.hasData()) {
    const store = new Store();
    await persistence.hydrate(store);
    console.log("PostgreSQL: hydrated existing store from the database.");
    return { store, persistence };
  }
  const { store } = buildSeedStore();
  store.registerAdmin(new Admin("Demo Admin", "admin@demo.com", "admin123"));
  await persistence.save(store);
  console.log("PostgreSQL: seeded a fresh store into the database.");
  return { store, persistence };
}

const { store, persistence } = await bootStore();
const auth = new AuthService(store);

const app = express();

// CORS: same-origin in production (the API serves the SPA), so requests are
// allowed whenever the Origin matches the Host — that keeps the `crossorigin`
// asset tags Vite emits working. Cross-origin dev access is granted only to
// explicitly listed origins (default: the Vite dev server). Never "*".
const allowedOrigins = (process.env.CLIENT_ORIGIN ?? "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    return next();
  }
  const host = req.headers.host;
  const sameOrigin = origin === `http://${host}` || origin === `https://${host}`;
  if (!sameOrigin && !allowedOrigins.includes(origin)) {
    throw new ApiError(403, `Origin "${origin}" is not allowed by CORS policy.`);
  }
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
    res.sendStatus(204);
    return;
  }
  next();
});

// Basic security headers (kept dependency-free; CSP is left to the reverse
// proxy / Vite build because the SPA uses inline styles).
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-XSS-Protection", "0");
  next();
});

app.use(express.json());

// Brute-force guard on the credential endpoints only (login, register, demo
// swap). `/auth/me` stays unlimited so page loads never trip the limiter.
// 50 attempts / 10 min per IP is a throttle, not a login cap.
const authLimiter = new RateLimiter({ limit: 50, windowMs: 10 * 60 * 1000 });
app.use(["/api/auth/login", "/api/auth/register", "/api/auth/demo"], authLimiter.middleware());

// Persist after every successful state change (debounced, flushed on exit).
let saveTimer: NodeJS.Timeout | null = null;
app.use("/api", (req, res, next) => {
  res.on("finish", () => {
    if (req.method !== "GET" && res.statusCode < 400) scheduleSave();
  });
  next();
});

function scheduleSave(): void {
  if (!persistence) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persistence
      .save(store)
      .catch((error) => console.error("Failed to persist store:", error));
  }, 400);
}

async function flushSave(): Promise<void> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (persistence) {
    try {
      await persistence.save(store);
    } catch (error) {
      console.error("Failed to persist store during shutdown:", error);
    }
  }
}

app.use("/api", buildRouter(store));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "e-comerce-server", time: new Date().toISOString() });
});

// --------------------------------------------------- production static site
// When the client has been built (client/dist), the API serves the SPA so a
// single process can host both the API and the storefront.
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

// Central error handling → JSON so the client can render friendly messages.
app.use(
  (error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    res.status(400).json({ error: message });
  }
);

const server = app.listen(PORT, () => {
  console.log(`⚙️  E-Comerce API listening on http://localhost:${PORT}`);
  console.log(`   Demo customers: alice@demo.com / bob@demo.com / charlotte@demo.com`);
  console.log(`   Admin: admin@demo.com`);
  console.log(`   Persistence: ${persistence ? "PostgreSQL" : "in-memory (set DATABASE_URL to enable)"}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal} — flushing persistence and shutting down.`);
  await flushSave();
  await persistence?.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
