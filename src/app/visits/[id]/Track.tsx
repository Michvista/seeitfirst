import type { Status } from "@/lib/rules";

const STEPS = [
  { label: "Paid", reached: ["paid", "accepted", "at_flat", "report_ready", "closed", "disputed"] },
  { label: "Taken", reached: ["accepted", "at_flat", "report_ready", "closed", "disputed"] },
  { label: "At the flat", reached: ["at_flat", "report_ready", "closed", "disputed"] },
  { label: "Report", reached: ["report_ready", "closed", "disputed"] },
] as const satisfies { label: string; reached: readonly Status[] }[];

/** Where the visit is, as four stops. */
export function Track({ status }: { status: Status }) {
  if (status === "cancelled") return null;
  const current = STEPS.findLastIndex((s) => (s.reached as readonly Status[]).includes(status));
  return (
    <ol className="track" aria-label="Progress">
      {STEPS.map((step, i) => (
        <li
          key={step.label}
          className={i < current ? "track__step track__step--done" : i === current ? "track__step track__step--now" : "track__step"}
          aria-current={i === current ? "step" : undefined}
        >
          {step.label}
        </li>
      ))}
    </ol>
  );
}
