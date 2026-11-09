import { isAxiosError } from "axios";

// Only use for reads: a lost response must not replay a non-idempotent command.
export async function readWithTransportRetry<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (!isAxiosError(error) || error.response
      || !["ERR_NETWORK", "ECONNABORTED", "ETIMEDOUT"].includes(error.code ?? "")) throw error;
    await new Promise(resolve => setTimeout(resolve, 100));
    return read();
  }
}
