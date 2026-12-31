/* eslint-disable @next/next/no-img-element -- private photos behind signed links, not optimisable */
import { DOOR_ROLES, NOTE_TOPICS } from "@/lib/input";
import type { VisitView } from "@/lib/view";
import { CheckFeed } from "./CheckFeed";

const MATCH = {
  yes: { label: "Yes, it is the place in the advert", tone: "good" },
  no: { label: "No, it does not match the advert", tone: "bad" },
  not_sure: { label: "Not sure it matches the advert", tone: "plain" },
} as const;

/** What the viewer saw. It says what was seen, never that a place is safe. */
export function Report({
  visit,
  mine = true,
}: {
  visit: Pick<VisitView, "report" | "viewer" | "checks">;
  mine?: boolean;
}) {
  const report = visit.report;
  if (!report) return null;
  const match = MATCH[report.sameAsAdvert];
  const notes = (Object.keys(NOTE_TOPICS) as (keyof typeof NOTE_TOPICS)[]).filter((k) => report.notes[k]);
  return (
    <article className="report" aria-labelledby="report-title">
      <header className="report__head">
        <h2 id="report-title">What {visit.viewer ? `@${visit.viewer}` : "the viewer"} saw</h2>
        <p className={`report__match report__match--${match.tone}`}>{match.label}</p>
        {report.leftEarly && <p className="report__early">The viewer left before finishing.</p>}
      </header>

      <section>
        <h3>{mine ? "Your questions" : "What they asked"}</h3>
        <ol className="answers">
          {report.answers.map((a, i) => (
            <li key={i} className="answer">
              <p className="answer__q">{a.question}</p>
              <p className="answer__a">{a.text || <em>No answer</em>}</p>
              {a.photo && <img className="answer__photo" src={a.photo} alt={`Photo for: ${a.question}`} />}
            </li>
          ))}
        </ol>
      </section>

      {visit.checks.length > 0 && (
        <section>
          <h3>Live checks</h3>
          <CheckFeed checks={visit.checks} />
        </section>
      )}

      <section>
        <h3>Also noticed</h3>
        <dl className="notes">
          <div>
            <dt>Opened the door</dt>
            <dd>{DOOR_ROLES[report.doorOpenedBy]}</dd>
          </div>
          {notes.map((k) => (
            <div key={k}>
              <dt>{NOTE_TOPICS[k]}</dt>
              <dd>{report.notes[k]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="report__limit">
        This is what one person saw on {new Date(report.createdAt).toLocaleDateString("en-GB")}. It
        does not prove who owns the flat. Never pay rent or a deposit to someone who rushes you.
      </p>
    </article>
  );
}
