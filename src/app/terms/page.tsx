import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms and safety" };

export default function Terms() {
  return (
    <main id="main" className="page prose">
      <h1>Terms and safety</h1>
      <p>Last changed 30 December 2026.</p>

      <h2>What See It First is</h2>
      <p>
        A renter pays a small amount of Pi for a student near the flat to visit it and report what
        they saw. That is all. We do not list flats, collect rent or deposits, sign contracts, or
        check who owns a flat.
      </p>
      <p>
        A report says what one person saw on one day. It is not a promise that a flat is safe, that
        a landlord or agent is real, or that a deal is fair.
      </p>

      <h2>Payments</h2>
      <ul>
        <li>All payments are in Pi, through Pi Browser. While we are on Pi&apos;s test network they use test Pi.</li>
        <li>The renter pays when booking. The renter gets it back if nobody takes the visit by its day, if they cancel before anyone does, or if the viewer does not come or sends no report by the end of the next day.</li>
        <li>The viewer is paid once they send a report, including if they left early for safety.</li>
      </ul>

      <h2>Rules for viewers</h2>
      <ul>
        <li>Visits happen in daylight, at the time booked. You may bring a friend.</li>
        <li>Leave at any point if you feel unsafe. You are still paid.</li>
        <li>You must not be the agent, landlord or caretaker of the flat, or know them.</li>
        <li>No photos of people, faces or documents. Never pay anyone at the flat.</li>
        <li>Report only what you saw. Anyone who lies in a report, or about who they are, is banned.</li>
      </ul>

      <h2>Rules for renters</h2>
      <ul>
        <li>Only book visits for a place you are really thinking of renting.</li>
        <li>Never ask a viewer to do anything unsafe, enter a room alone with a stranger, or pay anyone.</li>
      </ul>

      <h2>If something goes wrong</h2>
      <p>
        Use &ldquo;Report a problem&rdquo; on the visit. If you are in danger, leave and call 112.
      </p>
    </main>
  );
}
