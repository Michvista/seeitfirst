import type { Metadata } from "next";
import Link from "next/link";
import { Report } from "@/app/visits/[id]/Report";
import { Room } from "@/components/Room";
import { when } from "@/lib/labels";
import { sharedReport } from "@/lib/visits";

export const metadata: Metadata = { title: "A flat someone went to see", robots: { index: false, follow: false } };

export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
  const shared = await sharedReport((await params).token);
  if (!shared) {
    return (
      <main id="main" className="page">
        <Room kind="door">
          <div className="gate">
            <h1>This link has stopped working</h1>
            <p>Report links last a week, and stop if the report is being looked into. Ask for a new one.</p>
          </div>
        </Room>
      </main>
    );
  }
  return (
    <main id="main" className="page">
      <Room kind="meter">
        <div className="shared__head">
          <h1>A flat in {shared.area}</h1>
          <p>
            Seen {when(shared.date, shared.slot)}. Someone thinking of renting it paid a stranger to go
            and look, and shared this with you. The exact address is left out.
          </p>
        </div>
        <Report visit={shared} mine={false} />
        <p className="shared__more">
          <Link href="/">What is See It First?</Link>
        </p>
      </Room>
    </main>
  );
}
