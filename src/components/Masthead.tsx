"use client";

import Link from "next/link";
import { Mark } from "./Brand";
import { useSession } from "./Session";

const MODE_LABEL = {
  practice: "Practice mode",
  sandbox: "Pi sandbox",
  live: "Test Pi",
} as const;

export function Masthead() {
  const { mode, user, ready, signIn } = useSession();
  return (
    <header className="masthead">
      <Link className="masthead__brand" href="/">
        <Mark />
        <span>See It First</span>
      </Link>
      <span className="masthead__mode" title="Payments use Pi's test network. No real Pi moves.">
        {MODE_LABEL[mode]}
      </span>
      <nav className="masthead__nav" aria-label="Your account">
        {ready && user ? (
          <Link href="/visits">
            <span className="visually-hidden">Your visits, signed in as </span>@{user.username}
          </Link>
        ) : ready ? (
          <button className="link-button" type="button" onClick={() => signIn().catch(() => {})}>
            Sign in with Pi
          </button>
        ) : null}
      </nav>
    </header>
  );
}
