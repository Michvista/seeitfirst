import type { Metadata } from "next";
import { SignInGate } from "@/components/SignInGate";
import { VisitRoom } from "./VisitRoom";

export const metadata: Metadata = { title: "Visit" };

export default async function VisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main id="main" className="page">
      <SignInGate why="Sign in to open this visit.">
        <VisitRoom id={id} />
      </SignInGate>
    </main>
  );
}
