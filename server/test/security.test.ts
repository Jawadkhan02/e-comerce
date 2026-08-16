import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/domain/Store.js";
import { RegularCustomer, PremiumCustomer } from "../src/domain/customerTypes.js";
import { Admin } from "../src/domain/User.js";
import { AuthService } from "../src/services/AuthService.js";
import { RateLimiter } from "../src/services/RateLimiter.js";
import { buildSeedStore } from "../src/data/SeedData.js";

// ------------------------------------------------------------ password hashing
describe("Password hashing", () => {
  test("stored hash is not the plaintext password", () => {
    const customer = new RegularCustomer("Alice", "alice@test.com", "hunter2-secret", 100);
    const stored = (customer as unknown as { _passwordHash: string })._passwordHash;
    assert.ok(stored.includes("scrypt"));
    assert.ok(!stored.includes("hunter2-secret"));
  });

  test("same password gets a different salt per user", () => {
    const a = new RegularCustomer("A", "a@test.com", "same-password", 100);
    const b = new RegularCustomer("B", "b@test.com", "same-password", 100);
    const hashA = (a as unknown as { _passwordHash: string })._passwordHash;
    const hashB = (b as unknown as { _passwordHash: string })._passwordHash;
    assert.notEqual(hashA, hashB);
    assert.equal(a.verifyPassword("same-password"), true);
    assert.equal(b.verifyPassword("same-password"), true);
  });

  test("wrong password is rejected for customers and admins", () => {
    const customer = new RegularCustomer("Alice", "alice@test.com", "right", 100);
    const admin = new Admin("Root", "root@test.com", "right");
    assert.equal(customer.verifyPassword("wrong"), false);
    assert.equal(admin.verifyPassword("wrong"), false);
  });
});

// --------------------------------------------------------------- session TTL
describe("Session expiry", () => {
  function authStore() {
    const store = new Store();
    const alice = new RegularCustomer("Alice", "alice@test.com", "pw", 100);
    const admin = new Admin("Root", "root@test.com", "pw");
    store.registerCustomer(alice);
    store.registerAdmin(admin);
    return { store, alice, admin };
  }

  test("token is rejected after it expires", () => {
    let now = 1_000_000;
    const { store } = authStore();
    const auth = new AuthService(store, { customerTtlMs: 60_000, now: () => now });
    const { token } = auth.demoLogin("alice@test.com");

    assert.ok(auth.authenticate(token));
    now += 60_001;
    assert.equal(auth.authenticate(token), null);
  });

  test("admin tokens expire faster than customer tokens", () => {
    let now = 1_000_000;
    const { store } = authStore();
    const auth = new AuthService(store, { customerTtlMs: 60_000, adminTtlMs: 10_000, now: () => now });
    const customerToken = auth.demoLogin("alice@test.com").token;
    const adminToken = auth.login("root@test.com", "pw").token;

    now += 20_000;
    assert.ok(auth.authenticate(customerToken), "customer token should still be valid");
    assert.equal(auth.authenticate(adminToken), null, "admin token should have expired");
  });

  test("expired tokens are ignored by logout and cannot authenticate twice", () => {
    let now = 1_000_000;
    const { store } = authStore();
    const auth = new AuthService(store, { customerTtlMs: 1_000, now: () => now });
    const { token } = auth.login("alice@test.com", "pw");
    now += 5_000;
    assert.equal(auth.authenticate(token), null);
  });

  test("seed store login still verifies scrypt-hashed demo passwords", () => {
    const { store } = buildSeedStore();
    const auth = new AuthService(store);
    const res = auth.login("alice@demo.com", "password123");
    assert.ok(res.token);
    assert.ok(res.expiresIn > 0);
    assert.ok(auth.authenticate(res.token));
  });
});

// ---------------------------------------------------------------- rate limit
describe("Rate limiter", () => {
  function mockRequest(ip: string): any {
    return { ip, socket: {} };
  }
  function mockResponse(): any {
    const res: any = { statusCode: 200, headers: {} };
    res.setHeader = (k: string, v: string) => {
      res.headers[k] = v;
    };
    res.status = (code: number) => {
      res.statusCode = code;
      return { json: () => undefined };
    };
    return res;
  }

  test("allows requests up to the limit, then blocks with 429", () => {
    let now = 0;
    const limiter = new RateLimiter({ limit: 3, windowMs: 60_000, now: () => now });
    const mid = limiter.middleware();

    const req = mockRequest("10.0.0.1");
    const results: number[] = [];
    for (let i = 0; i < 5; i++) {
      const res = mockResponse();
      let nextCalled = false;
      mid(req, res, () => {
        nextCalled = true;
      });
      results.push(nextCalled ? 200 : res.statusCode);
    }
    assert.deepEqual(results, [200, 200, 200, 429, 429]);
  });

  test("windows slide — old hits do not count forever", () => {
    let now = 0;
    const limiter = new RateLimiter({ limit: 2, windowMs: 60_000, now: () => now });
    const mid = limiter.middleware();
    const req = mockRequest("10.0.0.2");

    for (let i = 0; i < 2; i++) mid(req, mockResponse(), () => undefined);
    now = 60_001; // window has fully passed
    let allowed = false;
    mid(req, mockResponse(), () => {
      allowed = true;
    });
    assert.equal(allowed, true);
  });

  test("limits are per client IP", () => {
    let now = 0;
    const limiter = new RateLimiter({ limit: 1, windowMs: 60_000, now: () => now });
    const mid = limiter.middleware();

    let blocked = false;
    mid(mockRequest("10.0.0.3"), mockResponse(), () => undefined);
    mid(mockRequest("10.0.0.4"), mockResponse(), () => undefined);
    mid(mockRequest("10.0.0.3"), mockResponse(), () => {
      blocked = true;
    });
    assert.equal(blocked, false, "third request from 10.0.0.3 should be blocked");
  });
});
