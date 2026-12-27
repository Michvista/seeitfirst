export type PiNetworkName = "Pi Network" | "Pi Testnet";

export type PaymentDTO = {
  identifier: string;
  user_uid: string;
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  from_address: string;
  to_address: string;
  direction: "user_to_app" | "app_to_user";
  created_at: string;
  network: PiNetworkName;
  status: {
    developer_approved: boolean;
    transaction_verified: boolean;
    developer_completed: boolean;
    cancelled: boolean;
    user_cancelled: boolean;
  };
  transaction: null | { txid: string; verified: boolean; _link: string };
};

export type PiUser = { uid: string; username: string };

export type AppPaymentArgs = {
  amount: number;
  memo: string;
  metadata: Record<string, unknown>;
  uid: string;
};

/** Pi's Platform API, which keeps the app, Pi's servers and the chain in step. */
export interface PiPlatform {
  me(accessToken: string): Promise<PiUser>;
  getPayment(id: string): Promise<PaymentDTO>;
  approve(id: string): Promise<PaymentDTO>;
  complete(id: string, txid: string): Promise<PaymentDTO>;
  /** Starts a payment from the app's wallet to a user. Returns the open one if there is one. */
  createAppPayment(args: AppPaymentArgs): Promise<PaymentDTO>;
}

/** Sends Pi from the app's wallet for a payment Pi's servers already know about. */
export interface PiChain {
  /** The transaction already sent for this payment, if any. Prevents paying twice. */
  findSent(payment: PaymentDTO): Promise<string | null>;
  send(payment: PaymentDTO): Promise<string>;
}

export class PiApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly payment?: PaymentDTO,
  ) {
    super(`Pi API ${status}: ${code}`);
  }
}
