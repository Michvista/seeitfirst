"use client";

import { useState } from "react";
import { Note } from "@/components/Brand";
import { Camera } from "@/components/Camera";
import { Countdown } from "@/components/Countdown";
import { useSession } from "@/components/Session";
import { pi, when } from "@/lib/labels";
import type { VisitView } from "@/lib/view";
import { ActionButton } from "./Busy";
import { Report } from "./Report";
import { ReportForm } from "./ReportForm";
import type { Act } from "./use-visit";

const RULES = [
  "Go in daylight, at the time booked. You can bring a friend.",
  "Leave whenever you feel unsafe. You are still paid.",
  "No photos of people, faces or documents.",
  "Never pay anyone anything at the flat.",
];

export function Viewer({ visit, act, refresh }: { visit: VisitView; act: Act; refresh: () => Promise<void> }) {
  switch (visit.status) {
    case "paid":
      return <Take visit={visit} act={act} />;
    case "accepted":
      return (
        <>
          <section className="panel panel--booked">
            <h2>You are going {when(visit.date, visit.slot)}</h2>
            <p className="address">{visit.address}</p>
            <p className="panel__small">Only you can see this address. We delete it after the visit.</p>
          </section>
          <Rules />
          <section className="panel">
            <h2>At the flat?</h2>
            <p>Check in when you are at the door. @{visit.renter} will start sending live checks.</p>
            <ActionButton className="button button--go" run={() => act("arrive")}>
              I am at the flat
            </ActionButton>
            <ActionButton className="link-button" run={() => act("release")}>
              I cannot go: give the visit back
            </ActionButton>
          </section>
        </>
      );
    case "at_flat":
      return <AtFlat visit={visit} refresh={refresh} act={act} />;
    case "cancelled":
      return (
        <section className="panel">
          <h2>This visit did not happen</h2>
          <p>No report was sent in time, so @{visit.renter} got their Pi back.</p>
        </section>
      );
    default:
      return (
        <>
          <section className="panel panel--done">
            <h2>Report sent. Thank you.</h2>
            <p>
              {visit.payout === "completed"
                ? `${pi(visit.price)} was sent to your Pi wallet.`
                : visit.payout === "failed"
                  ? `Sending your ${pi(visit.price)} did not work yet. We will try again.`
                  : `We are sending ${pi(visit.price)} to your Pi wallet.`}
            </p>
          </section>
          <Report visit={visit} />
        </>
      );
  }
}

function Take({ visit, act }: { visit: VisitView; act: Act }) {
  const [sure, setSure] = useState(false);
  return (
    <>
      <section className="panel panel--earn">
        <h2>Earn {pi(visit.price)}</h2>
        <p>
          Go to a flat in <strong>{visit.area}</strong> {when(visit.date, visit.slot)}, answer the
          live checks, and tell @{visit.renter} what you saw. You see the exact address once you
          take it.
        </p>
        <h3>They want to know</h3>
        <ol className="plain-list">
          {visit.questions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </section>
      <Rules />
      <section className="panel">
        <label className="confirm">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
          <span>I am not the agent, landlord or caretaker of this flat, and I do not know them.</span>
        </label>
        <ActionButton
          className="button button--go"
          disabled={!sure}
          run={() => act("accept", { notConnected: true })}
        >
          Take this visit
        </ActionButton>
        <p className="panel__small">Anyone who lies about this is banned.</p>
      </section>
    </>
  );
}

function Rules() {
  return (
    <section className="panel panel--rules">
      <h2>Stay safe</h2>
      <ul className="plain-list">
        {RULES.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </section>
  );
}

function AtFlat({ visit, refresh, act }: { visit: VisitView; refresh: () => Promise<void>; act: Act }) {
  const { api } = useSession();
  const [shooting, setShooting] = useState<string>();
  const waiting = visit.checks.filter((c) => !c.answeredAt);
  const shootingCheck = waiting.find((c) => c.id === shooting);

  return (
    <>
      {waiting.map((c) => (
        <section key={c.id} className="panel panel--check" aria-live="assertive">
          <div className="incoming">
            <Note code={c.code} size="large" />
            <div>
              <p className="incoming__from">@{visit.renter} asks</p>
              <h2>{c.instruction}</h2>
              <p>Write <strong>{c.code}</strong> on paper and hold it up in the photo.</p>
            </div>
          </div>
          <Countdown until={c.dueAt} />
          <button className="button button--go" type="button" onClick={() => setShooting(c.id)}>
            Take the photo
          </button>
        </section>
      ))}
      {waiting.length === 0 && (
        <p className="quiet-wait">
          No check waiting. When @{visit.renter} sends one, it appears here with a number.
        </p>
      )}
      {shootingCheck && (
        <Camera
          label={shootingCheck.instruction}
          code={shootingCheck.code}
          onClose={() => setShooting(undefined)}
          onPhoto={async (photo) => {
            await api(`/api/visits/${visit.id}/checks/${shootingCheck.id}`, { body: photo });
            setShooting(undefined);
            await refresh();
          }}
        />
      )}
      <ReportForm visit={visit} act={act} />
    </>
  );
}
