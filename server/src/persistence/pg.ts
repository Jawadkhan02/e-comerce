import { Pool } from "pg";

export const DATABASE_URL = process.env.DATABASE_URL;

export function createPool(): Pool {
  return new Pool({ connectionString: DATABASE_URL });
}

/**
 * Idempotent schema. Financial numbers are kept as NUMERIC so money values
 * survive round-trips exactly; type-specific fields live in JSONB payloads.
 */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  kind          TEXT NOT NULL CHECK (kind IN ('customer','admin')),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  tier          TEXT,
  wallet_balance NUMERIC,
  created_at    TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL,
  name       TEXT NOT NULL,
  description TEXT NOT NULL,
  base_price NUMERIC NOT NULL,
  category   TEXT NOT NULL,
  image      TEXT NOT NULL,
  emoji      TEXT NOT NULL,
  payload    JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS discounts (
  code    TEXT PRIMARY KEY,
  type    TEXT NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id                   TEXT PRIMARY KEY,
  customer_id          TEXT NOT NULL REFERENCES users(id),
  delivery_method_type TEXT NOT NULL,
  status               TEXT NOT NULL,
  notes                TEXT NOT NULL DEFAULT '',
  created_at           TIMESTAMPTZ NOT NULL,
  history              JSONB NOT NULL,
  payment_receipt_id   TEXT,
  payment_method_type  TEXT,
  payment_amount       NUMERIC,
  payment_created_at   TIMESTAMPTZ,
  payment_refunded     BOOLEAN NOT NULL DEFAULT FALSE,
  invoice              JSONB,
  refund               JSONB
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id   TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  quantity   INT NOT NULL,
  unit_price NUMERIC NOT NULL,
  locked     BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (order_id, product_id)
);

CREATE TABLE IF NOT EXISTS order_discounts (
  order_id      TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  discount_code TEXT NOT NULL REFERENCES discounts(code),
  PRIMARY KEY (order_id, discount_code)
);

CREATE TABLE IF NOT EXISTS cart_lines (
  customer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id  TEXT NOT NULL REFERENCES products(id),
  quantity    INT NOT NULL,
  PRIMARY KEY (customer_id, product_id)
);
`;
