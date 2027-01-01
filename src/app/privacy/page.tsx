import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <main id="main" className="prose">
      <h1>Privacy</h1>
      <p>Last changed 31 December 2026.</p>

      <h2>What we keep</h2>
      <ul>
        <li>
          <strong>From Pi:</strong> your Pi username and an id Pi makes for this app. We never see
          your wallet&apos;s passphrase, and we never ask for it. Nobody from See It First ever will.
        </li>
        <li>
          <strong>Visits you book:</strong> the area, the exact address, the day, your questions and
          any advert screenshots you add.
        </li>
        <li>
          <strong>Visits you do:</strong> the photos you take and the report you write.
        </li>
        <li>
          <strong>Payments:</strong> Pi&apos;s payment id and the transaction id for each visit fee,
          payout and refund.
        </li>
      </ul>
      <p>We do not ask for your phone number, email, real name or location.</p>

      <h2>Who sees it</h2>
      <ul>
        <li>Anyone signed in sees a paid visit&apos;s area, day, questions, price
          and the renter&apos;s Pi username.</li>
        <li>Only the viewer who takes a visit sees the exact address, and only until they finish.</li>
        <li>
          Only the renter and the viewer see the photos and the report, unless the renter makes a link
          to it. Anyone with that link can read the report for 7 days, without the address or usernames.
        </li>
      </ul>
      <p>We do not sell or share your information, and we do not show ads.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li>The exact address is deleted as soon as the visit ends.</li>
        <li>
          We keep a scrambled mark of the address for up to 75 days. It can&apos;t be read back. It lets us tell a renter
          how many other people booked the same place, and never who.
        </li>
        <li>Photos are deleted 14 days after the visit ends.</li>
        <li>Payment records are kept so we can fix payment problems.</li>
      </ul>

      <h2>Photos</h2>
      <p>
        Every photo is re-saved on your phone before it is sent, which removes the location your
        phone may store in it. Viewers must not photograph people, faces or documents.
      </p>

      <h2>Ask us</h2>
      <p>
        To see or delete what we hold about you, use &ldquo;Report a problem&rdquo; on any of your
        visits.
      </p>
    </main>
  );
}
