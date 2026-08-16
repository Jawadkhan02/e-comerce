import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export type Role = "customer" | "admin";

/** Snapshot used to reconstruct a User when the store is hydrated from the DB. */
export interface UserRestoreData {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

/** scrypt cost parameters (same as the OWASP-listed values). */
const SCRYPT = { N: 16384, r: 8, p: 1, keyLen: 64 } as const;

/**
 * Hashes a password with a random per-user salt.
 * Format: `scrypt$N$r$p$salt$hash` — self-describing so parameters can be
 * raised later without breaking existing hashes.
 */
function hashPassword(password: string, salt = randomBytes(16)): string {
  const hash = scryptSync(password, salt, SCRYPT.keyLen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return [
    "scrypt",
    SCRYPT.N,
    SCRYPT.r,
    SCRYPT.p,
    salt.toString("base64"),
    hash.toString("base64"),
  ].join("$");
}

/** Constant-time comparison of a candidate against a stored scrypt hash. */
function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, n, r, p, saltB64, hashB64] = stored.split("$");
    if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
    const candidate = scryptSync(password, Buffer.from(saltB64, "base64"), SCRYPT.keyLen, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    const expected = Buffer.from(hashB64, "base64");
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

/**
 * Abstract base for every human actor on the platform.
 * Encapsulation: the password is stored as a salted scrypt hash and never
 * exposed; only `verifyPassword()` may compare against it.
 */
export abstract class User {
  protected readonly _id: string;
  protected readonly _name: string;
  protected readonly _email: string;
  protected readonly _passwordHash: string;
  protected readonly _createdAt: Date;

  constructor(name: string, email: string, password: string, restore?: UserRestoreData) {
    this._id = restore?.id ?? crypto.randomUUID();
    this._name = name;
    this._email = email.toLowerCase();
    this._passwordHash = restore?.passwordHash ?? hashPassword(password);
    this._createdAt = restore?.createdAt ?? new Date();
  }

  /** The only way to authenticate against the protected hash. */
  verifyPassword(password: string): boolean {
    return verifyPassword(password, this._passwordHash);
  }

  get id(): string {
    return this._id;
  }
  get name(): string {
    return this._name;
  }
  get email(): string {
    return this._email;
  }
  get createdAt(): Date {
    return this._createdAt;
  }

  /** The stored scrypt hash — needed to persist the account. */
  get passwordHash(): string {
    return this._passwordHash;
  }

  /** Each role is rendered differently through the UI. */
  abstract get role(): Role;
  abstract describe(): string;
}

export class Admin extends User {
  constructor(name: string, email: string, password: string, restore?: UserRestoreData) {
    super(name, email, password, restore);
  }

  get role(): Role {
    return "admin";
  }

  describe(): string {
    return `Administrator ${this._name} (${this._email})`;
  }
}
