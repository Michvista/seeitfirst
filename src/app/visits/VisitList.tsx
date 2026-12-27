"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "@/components/Session";
import { STATUS_LABEL, pi, when } from "@/lib/labels";
import type { VisitSummary } from "@/lib/view";

type Lists = { mine: VisitSummary[]; open: VisitSummary[] };

export function VisitList() {
  const { api } = useSession();
  const [lists, setLists] = useState<Lists>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    api<Lists>("/api/visits").then(setLists, (e: Error) => setError(e.message));
  }, [api]);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!lists) return <p className="loading" role="status">Loading your visits…</p>;

  return (
    <div className="lists">
      <section aria-labelledby="mine">
        <div className="lists__head">
          <h1 id="mine">Your visits</h1>
          <Link className="button button--small" href="/book">
            Book a visit
          </Link>
        </div>
        {lists.mine.length ? (
          <ul className="cards">
            {lists.mine.map((v) => (
              <Card key={v.id} visit={v} />
            ))}
          </ul>
        ) : (
          <p className="empty">You have not booked or taken a visit yet.</p>
        )}
      </section>
      <section aria-labelledby="open">
        <h2 id="open">Open visits near campus</h2>
        <p className="lists__lead">Take one, go in daylight, answer the checks, and get paid.</p>
        {lists.open.length ? (
          <ul className="cards">
            {lists.open.map((v) => (
              <Card key={v.id} visit={v} />
            ))}
          </ul>
        ) : (
          <p className="empty">No open visits right now. Check back later.</p>
        )}
      </section>
    </div>
  );
}

function Card({ visit }: { visit: VisitSummary }) {
  const tag = visit.role === "renter" ? "You booked" : visit.role === "viewer" ? "You are viewing" : null;
  return (
    <li>
      <Link className={`card card--${visit.status}`} href={`/visits/${visit.id}`}>
        <span className="card__top">
          {tag && <span className="card__tag">{tag}</span>}
          <span className="card__status">{visit.role === "other" ? `Earn ${pi(visit.price)}` : STATUS_LABEL[visit.status]}</span>
        </span>
        <strong className="card__area">{visit.area}</strong>
        <span className="card__meta">
          {when(visit.date, visit.slot)} · {visit.questionCount} {visit.questionCount === 1 ? "thing" : "things"} to check
        </span>
      </Link>
    </li>
  );
}
