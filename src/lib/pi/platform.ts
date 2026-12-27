import { PiApiError, type AppPaymentArgs, type PaymentDTO, type PiPlatform, type PiUser } from "./types";

const BASE = "https://api.minepi.com/v2";

export function piPlatform(apiKey: string): PiPlatform {
  async function call<T>(path: string, init: RequestInit & { auth?: string } = {}): Promise<T> {
    const response = await fetch(`${BASE}${path}`, {
      ...init,
      headers: {
        Authorization: init.auth ?? `Key ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(20_000),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new PiApiError(response.status, body.error ?? "unknown_error", body.payment);
    }
    return body as T;
  }

  return {
    me: (token) => call<PiUser>("/me", { auth: `Bearer ${token}` }),
    getPayment: (id) => call<PaymentDTO>(`/payments/${encodeURIComponent(id)}`),
    approve: (id) => call<PaymentDTO>(`/payments/${encodeURIComponent(id)}/approve`, { method: "POST" }),
    complete: (id, txid) =>
      call<PaymentDTO>(`/payments/${encodeURIComponent(id)}/complete`, {
        method: "POST",
        body: JSON.stringify({ txid }),
      }),
    async createAppPayment(payment: AppPaymentArgs) {
      try {
        return await call<PaymentDTO>("/payments", {
          method: "POST",
          body: JSON.stringify({ payment }),
        });
      } catch (error) {
        if (error instanceof PiApiError && error.code === "ongoing_payment_found" && error.payment) {
          return error.payment;
        }
        throw error;
      }
    },
  };
}
