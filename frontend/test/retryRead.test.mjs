import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { readWithTransportRetry } from "../src/lib/retryRead.ts";

test("a profile read recovers once from a transport failure", async () => {
  for (const code of ["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"]) {
    let calls = 0;
    const profile = { id: "parent", role: "parent" };
    assert.equal(await readWithTransportRetry(async () => {
      if (++calls === 1) throw new AxiosError("connection lost", code);
      return profile;
    }), profile);
    assert.equal(calls, 2);
  }
});

test("profile HTTP errors, cancellations and programming errors are not retried", async () => {
  for (const error of [
    ...[401, 403, 429, 500, 503].map(status =>
      new AxiosError("HTTP error", "ERR_BAD_RESPONSE", undefined, undefined, { status })),
    new AxiosError("cancelled", "ERR_CANCELED"),
    new Error("invalid response"),
  ]) {
    let calls = 0;
    await assert.rejects(readWithTransportRetry(async () => { calls++; throw error; }), value => value === error);
    assert.equal(calls, 1);
  }
});

test("profile retries stop after the second transport failure", async () => {
  const error = new AxiosError("still offline", "ERR_NETWORK");
  let calls = 0;
  await assert.rejects(readWithTransportRetry(async () => { calls++; throw error; }), value => value === error);
  assert.equal(calls, 2);
});
