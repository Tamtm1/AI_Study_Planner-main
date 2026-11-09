import assert from "node:assert/strict";
import test from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { handle } from "../src/index.js";
import { command, database, family } from "./helpers/d1.js";

test("reset links are single-use and revoke every old session and access-token version", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const hash = createHash("sha256").update("synthetic-reset-link").digest("hex");
  const expires = Math.floor(Date.now() / 1000) + 1800;
  const create = await handle(command("/internal/auth/password/create-reset", { id: randomUUID(), user_id: ids.parentUser, token_hash: hash, expires_at: expires }, env), env);
  assert.equal(create.status, 200);
  sqlite.prepare("INSERT INTO refresh_sessions(id,user_id,token_hash,expires_at) VALUES(?,?,?,?)").run(randomUUID(), ids.parentUser, "old-session", expires);
  const responses = await Promise.all([1, 2].map(() => handle(command("/internal/auth/password/reset", { token_hash: hash, hashed_password: "replacement-password-hash" }, env), env)));
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 400]);
  assert.equal(sqlite.prepare("SELECT auth_version FROM users WHERE id=?").get(ids.parentUser).auth_version, 1);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM refresh_sessions WHERE revoked_at IS NULL").get().count, 0);
  assert.ok(sqlite.prepare("SELECT used_at FROM password_reset_tokens").get().used_at);
  assert.equal((await handle(command("/internal/auth/session/create", { id: randomUUID(), user_id: ids.parentUser, token_hash: "stale-session", expires_at: expires, auth_version: 0 }, env), env)).status, 403);
  assert.equal((await handle(command("/internal/auth/session/create", { id: randomUUID(), user_id: ids.parentUser, token_hash: "fresh-session", expires_at: expires, auth_version: 1 }, env), env)).status, 201);
});

test("expired links and child self-recovery cannot change a password", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const hash = "a".repeat(64); const expires = Math.floor(Date.now() / 1000) + 1800;
  assert.equal((await handle(command("/internal/auth/password/create-reset", { id: randomUUID(), user_id: ids.studentUser, token_hash: hash, expires_at: expires }, env), env)).status, 404);
  sqlite.prepare("INSERT INTO password_reset_tokens(id,user_id,token_hash,expires_at) VALUES(?,?,?,1)").run(randomUUID(), ids.parentUser, hash);
  assert.equal((await handle(command("/internal/auth/password/reset", { token_hash: hash, hashed_password: "new-hash" }, env), env)).status, 400);
  assert.equal(sqlite.prepare("SELECT auth_version FROM users WHERE id=?").get(ids.parentUser).auth_version, 0);
});

test("password changes compare the old hash and serialize competing requests", async t => {
  const fixture = database(); t.after(fixture.close); const { sqlite, env } = fixture; const ids = family(sqlite);
  const responses = await Promise.all([1, 2].map(i => handle(command("/internal/auth/password/change", {
    actor_id: ids.parentUser, expected_hash: "synthetic-password-hash", hashed_password: `new-hash-${i}` }, env), env)));
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 409]);
  assert.equal(sqlite.prepare("SELECT auth_version FROM users WHERE id=?").get(ids.parentUser).auth_version, 1);
});
