import type { Metadata } from "next";
import { SignInGate } from "@/components/SignInGate";
import { BookForm } from "./BookForm";

export const metadata: Metadata = { title: "Book a visit" };

export default function BookPage() {
  return (
    <main id="main" className="page">
      <SignInGate why="Sign in to book a visit. Pi keeps your payment safe and tells us who you are.">
        <BookForm />
      </SignInGate>
    </main>
  );
}
