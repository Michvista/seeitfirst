"use client";

import { useEffect, useRef, useState } from "react";

export type PracticeAsk =
  | { kind: "sign-in"; resolve: (name: string | null) => void }
  | { kind: "pay"; amount: number; resolve: (go: boolean | null) => void };

const PEOPLE = [
  { name: "Tolu", does: "moving to Lagos, books visits" },
  { name: "Chidi", does: "lives near campus, does visits" },
  { name: "Amaka", does: "also does visits" },
];

/** Stands in for Pi Browser's own screens in practice mode. */
export function PracticeDialog({ ask }: { ask: PracticeAsk }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const close = () => ask.resolve(null);

  return (
    <dialog ref={dialog} className="practice" onCancel={close} aria-labelledby="practice-title">
      <p className="practice__tag">Practice mode: no real Pi</p>
      {ask.kind === "sign-in" ? (
        <>
          <h2 id="practice-title">Who are you?</h2>
          <p>In Pi Browser this is your Pi account. Here, pick a practice person.</p>
          <div className="practice__people">
            {PEOPLE.map((p) => (
              <button key={p.name} className="practice__person" type="button" onClick={() => ask.resolve(p.name)}>
                <strong>{p.name}</strong>
                <span>{p.does}</span>
              </button>
            ))}
          </div>
          <form
            className="practice__own"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^[a-z0-9_]{2,20}$/i.test(name)) ask.resolve(name);
            }}
          >
            <label htmlFor="practice-name">Or type a name</label>
            <input
              id="practice-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              pattern="[A-Za-z0-9_]{2,20}"
              autoComplete="off"
            />
            <button className="button button--quiet" type="submit">
              Use this name
            </button>
          </form>
        </>
      ) : (
        <>
          <h2 id="practice-title">Pay {ask.amount} test Pi?</h2>
          <p>
            In Pi Browser, Pi&apos;s own payment screen opens here and you sign with your wallet. In
            practice mode nothing is paid.
          </p>
          <button className="button" type="button" onClick={() => ask.resolve(true)}>
            Pay {ask.amount} test Pi
          </button>
        </>
      )}
      <button className="practice__close" type="button" onClick={close}>
        Cancel
      </button>
    </dialog>
  );
}
