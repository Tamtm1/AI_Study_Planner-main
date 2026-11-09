import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { refreshSession } from "../src/lib/session.ts";

test("a transient refresh releases the cross-tab lock before one recovery attempt", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const events = [];
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: {
    request: async (name, work) => {
      assert.equal(name, "studyplanner-session");
      events.push("locked");
      try { return await work(); }
      finally { events.push("released"); }
    },
  } } });
  try {
    let calls = 0;
    const value = await refreshSession(async () => {
      calls++;
      events.push(`request-${calls}`);
      if (calls === 1) throw new AxiosError("network lost", "ERR_NETWORK");
      return "recovered-session";
    });
    assert.equal(value, "recovered-session");
    assert.deepEqual(events, ["locked", "request-1", "released", "locked", "request-2", "released"]);
  } finally {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else delete globalThis.navigator;
  }
});

test("HTTP failures, cancellation and programming errors are not retried", async () => {
  for (const error of [
    new AxiosError("unauthorized", "ERR_BAD_REQUEST", undefined, undefined, { status: 401 }),
    new AxiosError("forbidden", "ERR_BAD_REQUEST", undefined, undefined, { status: 403 }),
    new AxiosError("quota", "ERR_BAD_REQUEST", undefined, undefined, { status: 429 }),
    new AxiosError("cancelled", "ERR_CANCELED"),
    new Error("programming error"),
  ]) {
    let calls = 0;
    await assert.rejects(refreshSession(async () => { calls++; throw error; }), value => value === error);
    assert.equal(calls, 1);
  }
});

test("refresh stops after the second transport failure", async () => {
  const failure = new AxiosError("still offline", "ERR_NETWORK");
  let calls = 0;
  await assert.rejects(refreshSession(async () => { calls++; throw failure; }), value => value === failure);
  assert.equal(calls, 2);
});
