import Image from "next/image";
import Link from "next/link";
import { CHECK_MINUTES } from "@/lib/rules";
import door from "@/rooms/door.jpg";
import meter from "@/rooms/meter-12.jpg";
import tap from "@/rooms/tap-47.jpg";
import windowPicture from "@/rooms/window-83.jpg";

const STEPS = [
  {
    picture: door,
    alt: "An orange front door with a hand-painted TO LET board beside it",
    title: "You book",
    text: "Say where the flat is, pick a day, and list up to five things you need to know.",
  },
  {
    picture: windowPicture,
    alt: "A window with burglar bars, with 83 on paper on the sill",
    title: "You watch it happen",
    text: "A student near campus goes there. You say what to show, and each photo needs its own new number.",
  },
  {
    picture: meter,
    alt: "A prepaid meter on a wall, with 12 on paper beside it",
    title: "You read the report",
    text: "Your answers with photos, whether it matches the advert, and what they noticed about water, power, noise and the road.",
  },
];

export default function Home() {
  return (
    <main id="main" className="home">
      <section className="hero">
        <div className="hero__words">
          <h1>A video can be copied. This can&rsquo;t.</h1>
          <p>
            Before you pay for a room in Lagos, a student who lives nearby goes to see it. We send them a number,
            and they have {CHECK_MINUTES} minutes to photograph it beside what you ask.
          </p>
          <div className="hero__actions">
            <Link className="button button--go" href="/book">
              Send someone to look
            </Link>
            <Link className="hero__other" href="/visits">
              Live near campus? Get paid to look
            </Link>
          </div>
        </div>
        <div className="hero__picture">
          <Image
            src={tap}
            alt="A tap filling a red bucket in a kitchen, with the number 47 on paper taped to the wall"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 60rem) 52vw, 100vw"
          />
        </div>
      </section>

      <section className="why" aria-labelledby="why">
        <h2 id="why">The photos look lovely. The flat may not exist.</h2>
        <p>
          Scammers send the same photos to everyone, show one room to ten people, and charge &ldquo;inspection
          fees&rdquo; for flats that aren&rsquo;t there. A video could be from last year, or from another flat.
          Nobody can prepare for a number we pick after you ask.
        </p>
      </section>

      <ol className="steps" aria-label="How a visit works">
        {STEPS.map(({ picture, alt, title, text }) => (
          <li key={title} className="step">
            <div className="step__picture">
              <Image src={picture} alt={alt} fill sizes="(min-width: 48rem) 33vw, 100vw" />
            </div>
            <h2>{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ol>

      <section className="earn" aria-labelledby="earn">
        <div>
          <h2 id="earn">You live near campus. You get paid to look.</h2>
          <p>
            Take visits near you in daylight, answer the renter&rsquo;s checks, and write what you saw. You are paid
            for going, whatever you find.
          </p>
          <Link className="button" href="/visits">
            See open visits
          </Link>
        </div>
        <ul>
          <li>Daytime visits only, and you can bring a friend.</li>
          <li>Leave at any point and you are still paid.</li>
          <li>No photos of people, faces or documents.</li>
          <li>You may not be the agent or landlord, or know them.</li>
        </ul>
      </section>

      <section className="honest" aria-labelledby="honest">
        <h2 id="honest">What a report can&rsquo;t tell you</h2>
        <p>
          It tells you what a person saw in that flat on that day. It does not say a flat is &ldquo;safe&rdquo; or a
          landlord is real: seeing a room does not prove who owns it.
        </p>
        <p>
          We never touch rent, deposits or contracts. Pay those only once you are sure, and never to someone who
          rushes you.
        </p>
      </section>
    </main>
  );
}
