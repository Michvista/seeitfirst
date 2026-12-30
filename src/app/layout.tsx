import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono, Caveat } from "next/font/google";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { SessionProvider } from "@/components/Session";
import type { PiMode } from "@/lib/client/pi-sdk";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
// The number written on paper in a live check.
const hand = Caveat({ subsets: ["latin"], weight: "700", variable: "--font-hand" });

const description =
  "Before you pay for a room in another city, a student who lives nearby visits and shows it to you live.";

// PiNet and chat apps read these tags to preview the app. The pictures are the image files next
// to this one: icon, apple-icon and opengraph-image.
export const metadata: Metadata = {
  metadataBase: new URL("https://seeitfirst-app.vercel.app"),
  title: { default: "See It First", template: "%s | See It First" },
  description,
  applicationName: "See It First",
  openGraph: { type: "website", siteName: "See It First", title: "See It First", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f5f2ea" };

const mode: PiMode =
  process.env.PI_MODE === "live" || process.env.PI_MODE === "sandbox" ? process.env.PI_MODE : "practice";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable} ${hand.variable}`}
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <SessionProvider mode={mode}>
          <Masthead />
          {children}
        </SessionProvider>
        <footer className="footer">
          <p>
            See It First tells you what a viewer saw. It cannot tell you who owns a flat, and it
            never handles rent or deposits.
          </p>
          <p>Payments use Pi&apos;s test network. No real Pi moves yet.</p>
          <p className="footer__links">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms and safety</Link>
          </p>
        </footer>
      </body>
    </html>
  );
}
