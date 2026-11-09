import assert from "node:assert/strict";
import test from "node:test";
import { handle } from "../src/index.js";
import { command, database } from "./helpers/d1.js";

test("registration budgets honor the supported test limit and reject oversized overrides", async t => {
  const fixture = database(); t.after(fixture.close);
  t.mock.method(Date, "now", () => Date.UTC(2026, 9, 18, 12, 5));
  for (const [configured, expected, bucket] of [[undefined, 20, "a"], [100, 100, "b"], [1000, 20, "c"]]) {
    const env = { ...fixture.env, REGISTER_REQUEST_LIMIT: configured };
    const attempt = () => handle(command("/internal/auth/attempt", {
      kind: "register", bucket_key: bucket.repeat(64),
    }, env), env);
    for (let index = 0; index < expected; index++) {
      assert.equal((await attempt()).status, 200, `configured=${configured}, request=${index + 1}`);
    }
    const blocked = await attempt();
    assert.equal(blocked.status, 429);
    const error = await blocked.json();
    assert.equal(error.error, "AUTH_RATE_LIMITED");
    assert.ok(error.retry_after > 0 && error.retry_after <= 900);
    assert.equal((await attempt()).status, 429);
  }
});
