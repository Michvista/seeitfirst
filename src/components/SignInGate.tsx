"use client";

import { useState } from "react";
import { Room } from "./Room";
import { useSession } from "./Session";

/** Shows its children once the person is signed in with Pi. */
export function SignInGate({ why, children }: { why: string; children: React.ReactNode }) {
  const { user, ready, signIn, mode } = useSession();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  if (!ready) return null;
  if (user) return children;
  return (
    <Room kind="door">
      <section className="gate">
        <h1>Sign in with Pi</h1>
        <p>{why}</p>
        <p className="gate__small">
          We only ask Pi for your username. We never see your wallet&apos;s passphrase, and nobody
          here will ever ask for it.
        </p>
        <button
          className="button button--go"
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(undefined);
            try {
              await signIn();
            } catch (e) {
              setError(e instanceof Error ? e.message : "Pi did not answer. Try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Waiting for Pi…" : mode === "practice" ? "Sign in (practice)" : "Sign in with Pi"}
        </button>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </section>
    </Room>
  );
}
