"use client";

/* eslint-disable @next/next/no-img-element -- private photos behind signed links, not optimisable */
import { useState } from "react";
import { useSession } from "@/components/Session";
import { toJpeg } from "@/lib/client/photo";
import { pi, when } from "@/lib/labels";
import { MAX_ADVERT_PHOTOS, MAX_CHECKS } from "@/lib/rules";
import type { SameAddress, VisitView } from "@/lib/view";
import { ActionButton } from "./Busy";
import { CheckFeed } from "./CheckFeed";
import { Report } from "./Report";
import type { Act } from "./use-visit";

export function Renter(props: { visit: VisitView; act: Act; refresh: () => Promise<void> }) {
  return (
    <>
      {props.visit.sameAddress && <SameAddressNote {...props.visit.sameAddress} />}
      <Steps {...props} />
    </>
  );
}

/** One room shown to many people is how this scam usually works, so say how many, and what was found. */
function SameAddressNote({ renters, not_as_advertised: wrong, as_advertised: right }: SameAddress) {
  const people = renters === 1 ? "1 other person" : `${renters} other people`;
  return (
    <section className={`panel same ${wrong ? "same--wrong" : ""}`}>
      <h2>{people} booked a visit to this address</h2>
      <p>
        {wrong > 0 && `${wrong === 1 ? "One visit" : `${wrong} visits`} found it did not match the advert. `}
        {right > 0 && `${right === 1 ? "One visit" : `${right} visits`} found it did match. `}
        That was in the last 60 days. It can be a popular flat, or one room promised to many people. Don&apos;t pay to
        &ldquo;hold&rdquo; it.
      </p>
    </section>
  );
}

function Steps({ visit, act, refresh }: { visit: VisitView; act: Act; refresh: () => Promise<void> }) {
  switch (visit.status) {
    case "posted":
      return <PayStep visit={visit} act={act} refresh={refresh} />;
    case "paid":
      return (
        <section className="panel panel--wait">
          <h2>Waiting for a student near campus to take it</h2>
          <p>We will show their Pi username here as soon as someone does.</p>
          <ActionButton className="button button--quiet" run={() => act("cancel")}>
            Cancel and get {pi(visit.price)} back
          </ActionButton>
        </section>
      );
    case "accepted":
      return (
        <section className="panel panel--booked">
          <h2>@{visit.viewer} is going {when(visit.date, visit.slot)}</h2>
          <p>Keep this page open on the day. When they arrive, you can send live checks from here.</p>
          {visit.actions.includes("no_show") && (
            <>
              <p>The time you booked has passed and they have not checked in.</p>
              <ActionButton className="button button--quiet" run={() => act("no_show")}>
                They did not come: get {pi(visit.price)} back
              </ActionButton>
            </>
          )}
        </section>
      );
    case "at_flat":
      return <LiveRoom visit={visit} act={act} />;
    case "cancelled":
      return (
        <section className="panel">
          <h2>{visit.viewer ? "This visit did not happen" : "This visit was cancelled"}</h2>
          {visit.viewer && <p>@{visit.viewer} took it but never sent a report.</p>}
          {visit.refund && (
            <p>
              {visit.refund === "completed"
                ? `${pi(visit.price)} was sent back to your Pi wallet.`
                : `We are sending ${pi(visit.price)} back to your Pi wallet.`}
            </p>
          )}
        </section>
      );
    default:
      return (
        <>
          <Report visit={visit} />
          {visit.status === "disputed" ? (
            <section className="panel">
              <h2>We are looking at this report</h2>
              <p>A person will read what you told us. Anyone who lied in a report is banned.</p>
            </section>
          ) : (
            <>
              <Share id={visit.id} area={visit.area} />
              <Dispute act={act} />
            </>
          )}
        </>
      );
  }
}

function PayStep({ visit, act, refresh }: { visit: VisitView; act: Act; refresh: () => Promise<void> }) {
  const { api, pay } = useSession();
  const [note, setNote] = useState<string>();

  async function addAdvert(files: FileList | null) {
    for (const file of [...(files ?? [])].slice(0, MAX_ADVERT_PHOTOS - visit.advertPhotos.length)) {
      await api(`/api/visits/${visit.id}/photos?kind=advert`, { body: await toJpeg(file) });
    }
    await refresh();
  }

  return (
    <>
      <section className="panel">
        <h2>Add the advert&apos;s photos</h2>
        <p>
          Optional. Screenshots from the listing let the viewer tell you if it is the same place. Up
          to {MAX_ADVERT_PHOTOS}.
        </p>
        {visit.advertPhotos.length > 0 && (
          <div className="thumbs">
            {visit.advertPhotos.map((src, i) => (
              <img key={src} src={src} alt={`Advert photo ${i + 1}`} />
            ))}
          </div>
        )}
        {visit.advertPhotos.length < MAX_ADVERT_PHOTOS && (
          <label className="button button--quiet">
            Choose screenshots
            <input
              className="visually-hidden"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) =>
                addAdvert(e.target.files).catch((err: Error) => setNote(err.message))
              }
            />
          </label>
        )}
        {note && <p className="form-error" role="alert">{note}</p>}
      </section>
      <section className="panel panel--pay">
        <h2>Pay {pi(visit.price)} to open the visit</h2>
        <p>
          Students near campus see it once it is paid. If nobody takes it, or you cancel first, you
          get it back.
        </p>
        <ActionButton
          className="button button--go"
          busyText="Waiting for Pi…"
          run={async () => {
            if (await pay(visit.id, visit.price)) await refresh();
          }}
        >
          Pay {pi(visit.price)}
        </ActionButton>
        <ActionButton className="link-button" run={() => act("cancel")}>
          Cancel this visit
        </ActionButton>
      </section>
    </>
  );
}

function LiveRoom({ visit, act }: { visit: VisitView; act: Act }) {
  const [request, setRequest] = useState("");
  const canAsk = visit.actions.includes("ask_check");
  const left = MAX_CHECKS - visit.checks.length;
  return (
    <>
      <section className="panel panel--live">
        <p className="live-pill">
          <span className="live-pill__dot" aria-hidden="true" /> @{visit.viewer} is at the flat
        </p>
        <h2>Ask for a live check</h2>
        <p>
          We give them a number to write on paper and 3 minutes to photograph it with what you ask.
          A copied photo cannot have your number on it.
        </p>
        <label className="visually-hidden" htmlFor="request">
          What should they show? Leave empty and we choose.
        </label>
        <input
          id="request"
          value={request}
          maxLength={140}
          onChange={(e) => setRequest(e.target.value)}
          placeholder="What to show, e.g. the inside of the wardrobe"
        />
        <ActionButton
          className="button button--go"
          disabled={!canAsk}
          run={async () => {
            await act("check", { request: request.trim() || undefined });
            setRequest("");
          }}
        >
          {request.trim() ? "Send this check" : "Send a check we choose"}
        </ActionButton>
        <p className="panel__small">
          {left === 0
            ? "You have used all your checks."
            : !canAsk
              ? "Wait for the photo before you send the next one."
              : `${left} of ${MAX_CHECKS} checks left.`}
        </p>
      </section>
      <CheckFeed checks={visit.checks} />
    </>
  );
}

function Share({ id, area }: { id: string; area: string }) {
  const { api } = useSession();
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  return (
    <section className="panel">
      <h2>Show someone you trust</h2>
      <p>
        Anyone with this link can read the report and see its photos for 7 days. It leaves out the
        address and both usernames. You can&apos;t take a link back.
      </p>
      <ActionButton
        className="button button--quiet"
        run={async () => {
          const { path } = await api<{ path: string }>(`/api/visits/${id}/share`, { body: {} });
          const url = new URL(path, window.location.href).href;
          setLink(url);
          try {
            if (navigator.share) await navigator.share({ title: `A flat in ${area}`, url });
            else {
              await navigator.clipboard.writeText(url);
              setNote("Copied. Paste it into a message.");
            }
          } catch {
            setNote("Copy the link below.");
          }
        }}
      >
        Get a link
      </ActionButton>
      {link && (
        <input className="share__link" readOnly value={link} aria-label="Report link" onFocus={(e) => e.target.select()} />
      )}
      <p role="status">{note}</p>
    </section>
  );
}

function Dispute({ act }: { act: Act }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <button className="link-button" type="button" onClick={() => setOpen(true)}>
        Something in this report is wrong
      </button>
    );
  }
  return (
    <section className="panel">
      <label htmlFor="dispute">What is wrong with the report?</label>
      <textarea id="dispute" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      <ActionButton className="button" disabled={reason.trim().length < 3} run={() => act("dispute", { reason })}>
        Send to See It First
      </ActionButton>
    </section>
  );
}
