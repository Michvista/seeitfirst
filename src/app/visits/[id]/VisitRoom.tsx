"use client";

import Link from "next/link";
import { useState } from "react";
import { Room, type RoomKind } from "@/components/Room";
import { STATUS_LABEL, when } from "@/lib/labels";
import type { Status } from "@/lib/rules";
import { ActionButton } from "./Busy";
import { Renter } from "./Renter";
import { Track } from "./Track";
import { useVisit, type Act } from "./use-visit";
import { Viewer } from "./Viewer";

const ROOM: Partial<Record<Status, RoomKind>> = { at_flat: "window", report_ready: "meter", closed: "meter", disputed: "meter" };

export function VisitRoom({ id }: { id: string }) {
  const { visit, error, refresh, act } = useVisit(id);

  if (!visit) {
    return (
      <Room kind="door">
        {error ? (
          <section className="gate">
            <h1>{error}</h1>
            <Link href="/visits">Back to your visits</Link>
          </section>
        ) : (
          <p className="loading" role="status">Opening the visit…</p>
        )}
      </Room>
    );
  }

  const Body = visit.role === "renter" ? Renter : Viewer;
  return (
    <Room kind={ROOM[visit.status] ?? "door"}>
      <div className="room">
        <header className="room__head">
          <Link className="room__back" href="/visits">
            Your visits
          </Link>
          <p className="room__status">{STATUS_LABEL[visit.status]}</p>
          <h1>{visit.area}</h1>
          <p className="room__when">{when(visit.date, visit.slot)}</p>
          <Track status={visit.status} />
        </header>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <Body visit={visit} act={act} refresh={refresh} />
        {visit.actions.includes("flag") && <Flag act={act} />}
      </div>
    </Room>
  );
}

function Flag({ act }: { act: Act }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p className="flag__sent">Thank you. We will look at it.</p>;
  if (!open) {
    return (
      <button className="link-button flag" type="button" onClick={() => setOpen(true)}>
        Report a problem with this visit
      </button>
    );
  }
  return (
    <section className="panel flag">
      <label htmlFor="flag">What happened?</label>
      <textarea id="flag" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      <ActionButton
        className="button"
        disabled={reason.trim().length < 3}
        run={async () => {
          await act("flag", { reason });
          setSent(true);
        }}
      >
        Send the report
      </ActionButton>
      <p className="panel__small">If you are in danger, leave and call 112.</p>
    </section>
  );
}
