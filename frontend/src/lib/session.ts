import { isAxiosError } from "axios";

// Web Locks serialize cookie rotation across tabs; tokens remain in memory.
export function withSessionLock<T>(work: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("studyplanner-session", work);
  }
  return work();
}

// A failed transport is not proof that the refresh cookie is invalid. Release
// the lock before one retry so another tab can finish rotating the shared cookie.
// HTTP failures and explicit cancellation retain the existing fail-closed path.
export async function refreshSession<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await withSessionLock(work);
  } catch (error) {
    if (!isAxiosError(error) || error.response
      || !["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "")) throw error;
    await new Promise(resolve => setTimeout(resolve, 100));
    return withSessionLock(work);
  }
}

export type SessionEvent = { type: "signed-out" } | { type: "account-changed"; userId: string };
export function publishSession(event: SessionEvent) {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("studyplanner-session");
  channel.postMessage(event);
  channel.close();
}
