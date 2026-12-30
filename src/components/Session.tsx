"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { loadPiSdk, type PiMode, type PiSdk } from "@/lib/client/pi-sdk";
import { PracticeDialog, type PracticeAsk } from "./PracticeDialog";

const STORE = "see-it-first.session";
export const FEE_MEMO = "See It First visit";

type SignedIn = { token: string; username: string };

type Session = {
  mode: PiMode;
  user: SignedIn | null;
  /** False until the saved sign-in has been read, so pages do not flash "sign in". */
  ready: boolean;
  signIn(): Promise<void>;
  signOut(): void;
  api<T = unknown>(path: string, init?: { method?: string; body?: unknown }): Promise<T>;
  /** Runs Pi's payment for a visit's fee. Resolves false if the renter backed out. */
  pay(visitId: string, amount: number): Promise<boolean>;
};

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs SessionProvider");
  return session;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(token: string | null, path: string, init: { method?: string; body?: unknown } = {}) {
  const isBytes = init.body instanceof Blob;
  const response = await fetch(path, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.body === undefined ? {} : { "Content-Type": isBytes ? "image/jpeg" : "application/json" }),
    },
    body: init.body === undefined ? undefined : isBytes ? (init.body as Blob) : JSON.stringify(init.body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(response.status, data.error ?? "Something went wrong. Try again.");
  }
  return data as T;
}

const base64url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

export function SessionProvider({ mode, children }: { mode: PiMode; children: React.ReactNode }) {
  const [user, setUser] = useState<SignedIn | null>(null);
  const [ready, setReady] = useState(false);
  const [practice, setPractice] = useState<PracticeAsk | null>(null);
  const userRef = useRef<SignedIn | null>(null);
  // Pi may report a payment left half done before we have a session to send it with.
  const leftOver = useRef<string[]>([]);
  // The saved sign-in survives a reload, but Pi's SDK forgets, and refuses to take a payment
  // until it has been asked again.
  const piReady = useRef(false);

  const save = useCallback((next: SignedIn | null) => {
    userRef.current = next;
    setUser(next);
    if (next) sessionStorage.setItem(STORE, JSON.stringify(next));
    else sessionStorage.removeItem(STORE);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(STORE);
    // Reading browser storage has to wait until the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) save(JSON.parse(saved) as SignedIn);
    setReady(true);
  }, [save]);

  const api = useCallback(
    async <T,>(path: string, init?: { method?: string; body?: unknown }) => {
      try {
        return await call<T>(userRef.current?.token ?? null, path, init);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) save(null);
        throw error;
      }
    },
    [save],
  );

  const askName = useCallback(
    () => new Promise<string | null>((resolve) => setPractice({ kind: "sign-in", resolve })),
    [],
  );
  const askToPay = useCallback(
    (amount: number) =>
      new Promise<boolean | null>((resolve) => setPractice({ kind: "pay", amount, resolve })),
    [],
  );

  const finishLeftOver = useCallback(async () => {
    const token = userRef.current?.token;
    if (!token) return;
    for (const paymentId of leftOver.current.splice(0)) {
      await call(token, "/api/pi/incomplete", { body: { paymentId } }).catch(() => {});
    }
  }, []);

  const askPi = useCallback(
    async (sdk: PiSdk) => {
      const auth = await sdk.authenticate(["username", "payments"], (payment) => {
        leftOver.current.push(payment.identifier);
        void finishLeftOver();
      });
      piReady.current = true;
      return auth;
    },
    [finishLeftOver],
  );

  const signIn = useCallback(async () => {
    let accessToken: string;
    if (mode === "practice") {
      const name = await askName();
      setPractice(null);
      if (!name) return;
      accessToken = `practice:${name}`;
    } else {
      accessToken = (await askPi(await loadPiSdk(mode))).accessToken;
    }
    const session = await call<SignedIn>(null, "/api/session", { body: { accessToken } });
    save({ token: session.token, username: session.username });
    await finishLeftOver();
  }, [askName, askPi, finishLeftOver, mode, save]);

  const pay = useCallback(
    async (visitId: string, amount: number): Promise<boolean> => {
      const username = userRef.current?.username;
      if (!username) throw new Error("Sign in with Pi first.");
      if (mode === "practice") {
        const go = await askToPay(amount);
        setPractice(null);
        if (!go) return false;
        const paymentId = `practice_${base64url(
          JSON.stringify({
            amount,
            memo: FEE_MEMO,
            metadata: { visitId },
            user_uid: `practice-${username.toLowerCase()}`,
            direction: "user_to_app",
          }),
        )}`;
        await api("/api/pi/approve", { body: { paymentId } });
        await api("/api/pi/complete", { body: { paymentId, txid: `practice-${Date.now()}` } });
        return true;
      }
      const sdk = await loadPiSdk(mode);
      if (!piReady.current) await askPi(sdk);
      return new Promise<boolean>((resolve, reject) => {
        sdk.createPayment(
          { amount, memo: FEE_MEMO, metadata: { visitId } },
          {
            onReadyForServerApproval: (paymentId) => {
              api("/api/pi/approve", { body: { paymentId } }).catch(reject);
            },
            onReadyForServerCompletion: (paymentId, txid) => {
              api("/api/pi/complete", { body: { paymentId, txid } }).then(() => resolve(true), reject);
            },
            onCancel: () => resolve(false),
            onError: (error, payment) => {
              if (payment?.transaction) {
                api("/api/pi/incomplete", { body: { paymentId: payment.identifier } }).then(
                  () => resolve(true),
                  reject,
                );
              } else reject(error);
            },
          },
        );
      });
    },
    [api, askPi, askToPay, mode],
  );

  const value = useMemo<Session>(
    () => ({ mode, user, ready, signIn, signOut: () => save(null), api, pay }),
    [mode, user, ready, signIn, save, api, pay],
  );

  return (
    <SessionContext.Provider value={value}>
      {children}
      {practice && <PracticeDialog ask={practice} />}
    </SessionContext.Provider>
  );
}
