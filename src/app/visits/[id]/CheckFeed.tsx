/* eslint-disable @next/next/no-img-element -- private photos behind signed links, not optimisable */
import { Note } from "@/components/Brand";
import { Countdown } from "@/components/Countdown";
import type { VisitView } from "@/lib/view";

type Check = VisitView["checks"][number];

const took = (c: Check) => {
  if (!c.answeredAt) return "";
  const s = Math.round((Date.parse(c.answeredAt) - Date.parse(c.issuedAt)) / 1000);
  return `Answered in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Each live check: what was asked, the number, and the photo once it arrives. */
export function CheckFeed({ checks }: { checks: Check[] }) {
  if (!checks.length) return null;
  return (
    <ol className="feed" aria-label="Live checks">
      {[...checks].reverse().map((c) => (
        <li key={c.id} className={`check ${c.answeredAt ? "check--done" : "check--waiting"}`}>
          <div className="check__ask">
            <Note code={c.code} size="small" />
            <p>{c.instruction}</p>
          </div>
          {c.photo ? (
            <figure className="check__photo">
              <img src={c.photo} alt={`${c.instruction}, with ${c.code} on paper`} />
              <figcaption>
                {took(c)}
                {c.late && <span className="check__late"> · after the 3 minutes</span>}
              </figcaption>
            </figure>
          ) : c.answeredAt ? (
            <p className="check__gone">{took(c)}. The photo was deleted 14 days after the visit.</p>
          ) : (
            <div className="check__wait">
              <Countdown until={c.dueAt} />
              <span>Waiting for the photo</span>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
