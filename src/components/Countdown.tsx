"use client";

import { useEffect, useState } from "react";

const format = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Time left to answer a live check. Turns red in the last minute. */
export function Countdown({ until }: { until: string }) {
  const end = Date.parse(until);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  const left = end - now;
  const state = left <= 0 ? "over" : left < 60_000 ? "short" : "ok";
  return (
    <span className={`countdown countdown--${state}`} role="timer" aria-live="off">
      <span className="countdown__dot" aria-hidden="true" />
      {left <= 0 ? "Time is up" : `${format(left)} left`}
    </span>
  );
}
