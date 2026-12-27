"use client";

import { useState } from "react";

/** A button that runs an action once, shows it is working, and shows any error under it. */
export function ActionButton({
  run,
  children,
  busyText = "One moment…",
  className = "button",
  disabled,
}: {
  run: () => Promise<unknown>;
  children: React.ReactNode;
  busyText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <div className="action">
      <button
        className={className}
        type="button"
        disabled={busy || disabled}
        onClick={async () => {
          setBusy(true);
          setError(undefined);
          try {
            await run();
          } catch (e) {
            setError(e instanceof Error ? e.message : "That did not work. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? busyText : children}
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
