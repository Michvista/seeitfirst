import type { Metadata } from "next";
import { Room } from "@/components/Room";
import { SignInGate } from "@/components/SignInGate";
import { VisitList } from "./VisitList";

export const metadata: Metadata = { title: "Visits" };

export default function VisitsPage() {
  return (
    <main id="main" className="page">
      <SignInGate why="Sign in to see your visits, or to take one near you.">
        <Room kind="door">
          <VisitList />
        </Room>
      </SignInGate>
    </main>
  );
}
