// The parts of Pi's browser SDK this app uses. See pi-apps/pi-platform-docs, SDK_reference.md.

export type PiMode = "practice" | "sandbox" | "live";

export type SdkPayment = { identifier: string; transaction: null | { txid: string } };

type PaymentCallbacks = {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: SdkPayment) => void;
};

export type PiSdk = {
  init(options: { version: "2.0"; sandbox?: boolean }): void;
  authenticate(
    scopes: ("username" | "payments")[],
    onIncompletePaymentFound: (payment: SdkPayment) => void,
  ): Promise<{ accessToken: string; user: { uid: string; username?: string } }>;
  createPayment(
    data: { amount: number; memo: string; metadata: Record<string, unknown> },
    callbacks: PaymentCallbacks,
  ): void;
};

declare global {
  interface Window {
    Pi?: PiSdk;
  }
}

let loading: Promise<PiSdk> | undefined;

export function loadPiSdk(mode: Exclude<PiMode, "practice">): Promise<PiSdk> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://sdk.minepi.com/pi-sdk.js";
    script.onload = () => {
      if (!window.Pi) return reject(new Error("Pi's SDK loaded but did not start"));
      window.Pi.init({ version: "2.0", sandbox: mode === "sandbox" });
      resolve(window.Pi);
    };
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Could not load Pi's SDK. Open this app in Pi Browser."));
    };
    document.head.append(script);
  });
  return loading;
}
