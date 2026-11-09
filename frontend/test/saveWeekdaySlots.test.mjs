import assert from "node:assert/strict";
import test from "node:test";
import { saveWeekdaySlots } from "../src/features/students/utils/saveWeekdaySlots.ts";

test("Monday and Thursday share the entered class details and are saved once each", async () => {
  const requests = [];
  const details = { subject_name: "Toán", subject_id: "math", start_time: "18:00", end_time: "19:30", label: "Thầy Nam" };
  const result = await saveWeekdaySlots([3, 0, 3], async weekday => {
    requests.push({ ...details, weekday });
  });
  assert.deepEqual(requests, [{ ...details, weekday: 0 }, { ...details, weekday: 3 }]);
  assert.deepEqual(result, { savedDays: [0, 3], failedDays: [] });
});

test("a failed day does not lose successful days and retry only saves failed days", async () => {
  const persisted = [];
  const first = await saveWeekdaySlots([0, 3, 5], async weekday => {
    if (weekday === 3) throw new Error("Unavailable");
    persisted.push(weekday);
  });
  assert.deepEqual(first, { savedDays: [0, 5], failedDays: [3] });
  const retry = await saveWeekdaySlots(first.failedDays, async weekday => { persisted.push(weekday); });
  assert.deepEqual(retry, { savedDays: [3], failedDays: [] });
  assert.deepEqual(persisted, [0, 5, 3]);
});

test("total failure leaves all days available for retry", async () => {
  assert.deepEqual(await saveWeekdaySlots([0, 3], async () => { throw new Error("Offline"); }), {
    savedDays: [], failedDays: [0, 3],
  });
});
