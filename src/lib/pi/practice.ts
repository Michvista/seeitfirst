import type { AppPaymentArgs, PaymentDTO, PiChain, PiPlatform } from "./types";

// Practice mode stands in for Pi so the whole flow can be tried in any browser. Nothing here
// touches a chain. The payment is carried inside its own id, so the server keeps no fake state.

export const PRACTICE_TOKEN = "practice:";
const PRACTICE_PAYMENT = "practice_";

type Carried = Pick<PaymentDTO, "amount" | "memo" | "metadata" | "user_uid" | "direction">;

export function practicePaymentId(payment: Carried): string {
  return PRACTICE_PAYMENT + Buffer.from(JSON.stringify(payment)).toString("base64url");
}

function read(id: string, txid: string | null, completed: boolean): PaymentDTO {
  if (!id.startsWith(PRACTICE_PAYMENT)) throw new Error("Not a practice payment");
  const carried = JSON.parse(
    Buffer.from(id.slice(PRACTICE_PAYMENT.length), "base64url").toString(),
  ) as Carried;
  return {
    ...carried,
    identifier: id,
    from_address: "PRACTICE",
    to_address: "PRACTICE",
    created_at: new Date().toISOString(),
    network: "Pi Testnet",
    status: {
      developer_approved: true,
      transaction_verified: Boolean(txid),
      developer_completed: completed,
      cancelled: false,
      user_cancelled: false,
    },
    transaction: txid ? { txid, verified: true, _link: "" } : null,
  };
}

export const practicePlatform: PiPlatform = {
  async me(token) {
    const username = token.slice(PRACTICE_TOKEN.length);
    if (!token.startsWith(PRACTICE_TOKEN) || !/^[a-z0-9_]{2,20}$/i.test(username)) {
      throw new Error("Not a practice sign-in");
    }
    return { uid: `practice-${username.toLowerCase()}`, username };
  },
  getPayment: async (id) => read(id, null, false),
  approve: async (id) => read(id, null, false),
  complete: async (id, txid) => read(id, txid, true),
  createAppPayment: async ({ amount, memo, metadata, uid }: AppPaymentArgs) =>
    read(
      practicePaymentId({ amount, memo, metadata, user_uid: uid, direction: "app_to_user" }),
      null,
      false,
    ),
};

export const practiceChain: PiChain = {
  findSent: async () => null,
  send: async () => `practice-${crypto.randomUUID()}`,
};
