"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/components/Session";
import { MAX_QUESTIONS, SLOTS, addDays, lagosDate, slotIsOver, type Slot } from "@/lib/rules";

const SUGGESTIONS = [
  "Does water run from the taps?",
  "Is there a prepaid meter?",
  "Does the main door lock properly?",
  "Any sign of leaks or damp?",
  "How loud is it from the road?",
  "Is the room the size the advert says?",
];

const SLOT_KEYS = Object.keys(SLOTS) as Slot[];

export function BookForm() {
  const { api, mode } = useSession();
  const router = useRouter();
  const today = lagosDate();
  // Practice visits can be tried at any hour. Real ones cannot be booked for a time already gone.
  const gone = (day: string, slot: Slot) => mode !== "practice" && slotIsOver(day, slot);
  const firstDay = gone(today, "afternoon") ? addDays(today, 1) : today;
  const firstSlot = (day: string) => SLOT_KEYS.find((slot) => !gone(day, slot)) ?? "morning";
  const [date, setDate] = useState(firstDay);
  const [slot, setSlot] = useState<Slot>(() => firstSlot(firstDay));
  const [questions, setQuestions] = useState<string[]>([""]);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const full = questions.filter((q) => q.trim()).length >= MAX_QUESTIONS;

  function addQuestion(text: string) {
    setQuestions((qs) => {
      const filled = qs.filter((q) => q.trim());
      return filled.length >= MAX_QUESTIONS ? qs : [...filled, text];
    });
  }

  async function submit(form: FormData) {
    setBusy(true);
    setError(undefined);
    try {
      const { id } = await api<{ id: string }>("/api/visits", {
        body: {
          area: form.get("area"),
          address: form.get("address"),
          date: form.get("date"),
          slot: form.get("slot"),
          questions: questions.map((q) => q.trim()).filter(Boolean),
        },
      });
      router.push(`/visits/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save. Try again.");
      setBusy(false);
    }
  }

  return (
    <form className="form" action={submit}>
      <header className="form__head">
        <h1>Book a visit</h1>
        <p>A student near the flat goes there for you, in daylight, and shows you what you ask.</p>
      </header>

      <fieldset className="field-group">
        <legend>Where</legend>
        <div className="field">
          <label htmlFor="area">Area</label>
          <p className="field__hint" id="area-hint">
            Every viewer sees this. For example: Akoka, near UNILAG second gate.
          </p>
          <input id="area" name="area" required minLength={3} maxLength={80} aria-describedby="area-hint" />
        </div>
        <div className="field">
          <label htmlFor="address">Exact address</label>
          <p className="field__hint" id="address-hint">
            Only the viewer who takes the visit sees this, and we delete it when the visit ends.
          </p>
          <textarea id="address" name="address" required minLength={5} maxLength={200} rows={2} aria-describedby="address-hint" />
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>When</legend>
        <div className="field">
          <label htmlFor="date">Day</label>
          <input id="date" name="date" type="date" required value={date} min={firstDay} max={addDays(today, 14)} onChange={(e) => {
            setDate(e.target.value);
            if (gone(e.target.value, slot)) setSlot(firstSlot(e.target.value));
          }} />
        </div>
        <div className="field" role="radiogroup" aria-labelledby="slot-label">
          <span className="field__label" id="slot-label">
            Time of day
          </span>
          <div className="choices">
            {(Object.entries(SLOTS) as [Slot, (typeof SLOTS)[Slot]][]).map(([key, { label }]) => (
              <label className="choice" key={key}>
                <input type="radio" name="slot" value={key} required checked={slot === key} disabled={gone(date, key)} onChange={() => setSlot(key)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <p className="field__hint">Visits happen in daylight only.</p>
        </div>
      </fieldset>

      <fieldset className="field-group">
        <legend>What to check</legend>
        <p className="field__hint">Up to {MAX_QUESTIONS}. The viewer answers each one, with a photo.</p>
        <ol className="questions">
          {questions.map((q, i) => (
            <li key={i} className="questions__row">
              <label className="visually-hidden" htmlFor={`q${i}`}>
                Thing to check {i + 1}
              </label>
              <input
                id={`q${i}`}
                value={q}
                maxLength={140}
                placeholder="Type a question"
                onChange={(e) => setQuestions((qs) => qs.map((old, j) => (j === i ? e.target.value : old)))}
              />
              {questions.length > 1 && (
                <button
                  className="questions__remove"
                  type="button"
                  onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                >
                  <span className="visually-hidden">Remove thing to check {i + 1}</span>×
                </button>
              )}
            </li>
          ))}
        </ol>
        {!full && (
          <div className="suggestions">
            {SUGGESTIONS.filter((s) => !questions.includes(s)).map((s) => (
              <button key={s} className="chip" type="button" onClick={() => addQuestion(s)}>
                + {s}
              </button>
            ))}
            {questions.every((q) => q.trim()) && (
              <button className="chip chip--plain" type="button" onClick={() => setQuestions((qs) => [...qs, ""])}>
                + Write my own
              </button>
            )}
          </div>
        )}
      </fieldset>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button button--go" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Next: pay for the visit"}
      </button>
    </form>
  );
}
