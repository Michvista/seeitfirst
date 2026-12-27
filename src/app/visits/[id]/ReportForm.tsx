"use client";

/* eslint-disable @next/next/no-img-element -- private photos and local previews */
import { useEffect, useState } from "react";
import { Camera } from "@/components/Camera";
import { useSession } from "@/components/Session";
import { DOOR_ROLES, NOTE_TOPICS, type DoorRole, type ReportInput } from "@/lib/input";
import type { VisitView } from "@/lib/view";
import { ActionButton } from "./Busy";
import type { Act } from "./use-visit";

type Draft = {
  sameAsAdvert: ReportInput["sameAsAdvert"] | "";
  answers: { text: string; photoId: string | null; preview: string | null }[];
  notes: ReportInput["notes"];
  doorOpenedBy: DoorRole | "";
};

const empty = (count: number): Draft => ({
  sameAsAdvert: "",
  answers: Array.from({ length: count }, () => ({ text: "", photoId: null, preview: null })),
  notes: { water: "", power: "", noise: "", road: "" },
  doorOpenedBy: "",
});

/** The viewer's report. Kept in this tab as they type, in case Pi Browser reloads the page. */
export function ReportForm({ visit, act }: { visit: VisitView; act: Act }) {
  const { api } = useSession();
  const key = `see-it-first.report.${visit.id}`;
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(key);
    return saved ? { ...(JSON.parse(saved) as Draft) } : empty(visit.questions.length);
  });
  const [shooting, setShooting] = useState<number>();

  useEffect(() => {
    // Previews are local object links that do not survive a reload, so they are not kept.
    const kept = { ...draft, answers: draft.answers.map((a) => ({ ...a, preview: null })) };
    sessionStorage.setItem(key, JSON.stringify(kept));
  }, [draft, key]);

  const setAnswer = (i: number, change: Partial<Draft["answers"][number]>) =>
    setDraft((d) => ({ ...d, answers: d.answers.map((a, j) => (j === i ? { ...a, ...change } : a)) }));

  async function send(leftEarly: boolean) {
    if (!leftEarly && (!draft.sameAsAdvert || !draft.doorOpenedBy)) {
      throw new Error("Say whether it matches the advert and who opened the door.");
    }
    await act("report", {
      sameAsAdvert: draft.sameAsAdvert || "not_sure",
      doorOpenedBy: draft.doorOpenedBy || "not_seen",
      answers: draft.answers.map(({ text, photoId }) => ({ text, photoId })),
      notes: draft.notes,
      leftEarly,
    });
    sessionStorage.removeItem(key);
  }

  return (
    <form className="form report-form" onSubmit={(e) => e.preventDefault()}>
      <header className="form__head">
        <h2>Your report</h2>
        <p>Say what you saw. Do not guess, and do not say it is safe or not.</p>
      </header>

      <fieldset className="field-group">
        <legend>Is it the place in the advert?</legend>
        {visit.advertPhotos.length > 0 ? (
          <div className="thumbs">
            {visit.advertPhotos.map((src, i) => (
              <img key={src} src={src} alt={`Advert photo ${i + 1}`} />
            ))}
          </div>
        ) : (
          <p className="field__hint">@{visit.renter} did not add the advert&apos;s photos.</p>
        )}
        <div className="choices">
          {(
            [
              ["yes", "Yes"],
              ["no", "No"],
              ["not_sure", "Not sure"],
            ] as const
          ).map(([value, label]) => (
            <label className="choice" key={value}>
              <input
                type="radio"
                name="same"
                checked={draft.sameAsAdvert === value}
                onChange={() => setDraft((d) => ({ ...d, sameAsAdvert: value }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>Their questions</legend>
        {visit.questions.map((q, i) => (
          <div className="field answer-field" key={q}>
            <label htmlFor={`answer${i}`}>{q}</label>
            <textarea
              id={`answer${i}`}
              rows={2}
              maxLength={400}
              value={draft.answers[i]?.text ?? ""}
              onChange={(e) => setAnswer(i, { text: e.target.value })}
            />
            <div className="answer-field__photo">
              <AnswerPhoto answer={draft.answers[i]} />
              <button className="button button--small button--quiet" type="button" onClick={() => setShooting(i)}>
                {draft.answers[i]?.photoId ? "Retake photo" : "Add a photo"}
              </button>
            </div>
          </div>
        ))}
      </fieldset>

      <fieldset className="field-group">
        <legend>Who opened the door?</legend>
        <p className="field__hint">By role only. Never their name or a photo of them.</p>
        <div className="choices choices--stack">
          {(Object.entries(DOOR_ROLES) as [DoorRole, string][]).map(([value, label]) => (
            <label className="choice" key={value}>
              <input
                type="radio"
                name="door"
                checked={draft.doorOpenedBy === value}
                onChange={() => setDraft((d) => ({ ...d, doorOpenedBy: value }))}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>Anything else you noticed</legend>
        {(Object.entries(NOTE_TOPICS) as [keyof typeof NOTE_TOPICS, string][]).map(([k, label]) => (
          <div className="field" key={k}>
            <label htmlFor={`note-${k}`}>{label}</label>
            <input
              id={`note-${k}`}
              maxLength={200}
              value={draft.notes[k]}
              onChange={(e) => setDraft((d) => ({ ...d, notes: { ...d.notes, [k]: e.target.value } }))}
            />
          </div>
        ))}
      </fieldset>

      <ActionButton className="button button--go" busyText="Sending…" run={() => send(false)}>
        Send the report
      </ActionButton>
      <ActionButton className="link-button" busyText="Sending…" run={() => send(true)}>
        Leave now and send what I have. You are still paid.
      </ActionButton>

      {shooting !== undefined && (
        <Camera
          label={visit.questions[shooting]}
          onClose={() => setShooting(undefined)}
          onPhoto={async (photo) => {
            const { id } = await api<{ id: string }>(`/api/visits/${visit.id}/photos?kind=answer`, { body: photo });
            setAnswer(shooting, { photoId: id, preview: URL.createObjectURL(photo) });
            setShooting(undefined);
          }}
        />
      )}
    </form>
  );
}

function AnswerPhoto({ answer }: { answer: Draft["answers"][number] | undefined }) {
  if (answer?.preview) return <img src={answer.preview} alt="" />;
  if (answer?.photoId) return <span>Photo added</span>;
  return null;
}
