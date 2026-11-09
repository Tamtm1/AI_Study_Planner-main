import assert from "node:assert/strict";
import test from "node:test";

import { handle } from "../src/index.js";
import { requiredMigration } from "../src/health.js";

test("gateway rejects missing and incorrect shared secrets before reading D1", async () => {
  const env = { GATEWAY_SECRET: "private-secret" };
  for (const headers of [{}, { "x-gateway-secret": "wrong" }]) {
    const response = await handle(new Request("https://adapter.example/health", { headers }), env);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "unauthorized" });
  }
});

test("health reports D1 readiness and rejects an unavailable database", async () => {
  const request = new Request("https://adapter.example/health", {
    headers: { "x-gateway-secret": "private-secret" },
  });
  let calls = 0;
  const healthy = { GATEWAY_SECRET: "private-secret", DB: {
    prepare(sql) {
      if (sql.startsWith("SELECT name FROM d1_migrations")) {
        return { bind(name) { assert.equal(name, requiredMigration); return this; },
          async first() { calls += 1; return { name: requiredMigration }; } };
      }
      return { async all() { calls += 1; return { results: [] }; } };
    },
  } };
  const response = await handle(request, healthy);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok", schema_version: "0036" });
  assert.equal(calls, 2);
  const unavailable = { GATEWAY_SECRET: "private-secret", DB: {
    prepare() { throw new Error("database unavailable"); },
  } };
  const failed = await handle(request, unavailable);
  assert.equal(failed.status, 503);
});

test("health fails if the required migration or current schema is missing", async () => {
  const request = new Request("https://adapter.example/health", {
    headers: { "x-gateway-secret": "private-secret" },
  });
  for (const missingMigration of [true, false]) {
    const env = { GATEWAY_SECRET: "private-secret", DB: {
      prepare(sql) {
        if (sql.startsWith("SELECT name")) return { bind() { return this; },
          async first() { return missingMigration ? null : { name: requiredMigration }; } };
        throw new Error("no such column: source_reference");
      },
    } };
    const response = await handle(request, env);
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "database_error" });
  }
});
