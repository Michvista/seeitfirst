import Link from "next/link";
import { Note } from "@/components/Brand";
import { CHECK_MINUTES } from "@/lib/rules";

export default function Home() {
  return (
    <main id="main" className="home">
      <section className="hero">
        <div className="hero__words">
          <h1 className="hero__title">
            See the room <em>before</em> you pay for it.
          </h1>
          <p className="hero__lead">
            Moving to Lagos for school? A student who lives near campus visits the flat for you, and
            you ask for proof only someone standing in it could give.
          </p>
          <div className="hero__actions">
            <Link className="button button--go" href="/book">
              Book a visit
            </Link>
            <Link className="button button--quiet" href="/visits">
              Earn Pi doing visits
            </Link>
          </div>
        </div>
        <Scene />
      </section>

      <section className="band band--why" aria-labelledby="why">
        <h2 id="why">A video can be copied. This can&apos;t.</h2>
        <div className="why">
          <p>
            Scammers send the same photos to everyone, show one room to ten people, and charge
            &ldquo;inspection fees&rdquo; for flats that do not exist. A video proves nothing: it
            could be from last year, or from another flat.
          </p>
          <p className="why__point">
            So we pick a random number when you ask. Your viewer writes it on paper and photographs
            it in the room, in {CHECK_MINUTES} minutes. Nobody can prepare that in advance.
          </p>
        </div>
      </section>

      <section className="band" aria-labelledby="how">
        <h2 id="how">How a visit works</h2>
        <ol className="steps">
          <li className="step">
            <span className="step__number">1</span>
            <h3>Book</h3>
            <p>Say where the flat is, pick a day, and list up to five things you need to know.</p>
          </li>
          <li className="step">
            <span className="step__number">2</span>
            <h3>Watch it happen</h3>
            <p>
              A student near campus takes the visit. While they are there, you send live checks:
              &ldquo;Show the tap running, with 47 on paper.&rdquo;
            </p>
          </li>
          <li className="step">
            <span className="step__number">3</span>
            <h3>Read the report</h3>
            <p>
              Your five answers with photos, whether it matches the advert, and what they noticed
              about water, power, noise and the road.
            </p>
          </li>
        </ol>
      </section>

      <section className="band band--earn" aria-labelledby="earn">
        <div>
          <h2 id="earn">Live near campus? Get paid to look.</h2>
          <p>
            Take visits near you in daylight, answer the renter&apos;s checks, and write what you
            saw. You are paid for going, whatever you find.
          </p>
          <Link className="button button--go" href="/visits">
            See open visits
          </Link>
        </div>
        <ul className="promises">
          <li>Daytime visits only, and you can bring a friend.</li>
          <li>Leave at any point and you are still paid.</li>
          <li>No photos of people, faces or documents.</li>
          <li>You may not be the agent or landlord, or know them.</li>
        </ul>
      </section>

      <section className="band band--honest" aria-labelledby="honest">
        <h2 id="honest">What a report can and cannot tell you</h2>
        <div className="honest">
          <p>
            It tells you what a person saw in that flat on that day. It does not say a flat is
            &ldquo;safe&rdquo; or a landlord is real: seeing a room does not prove who owns it.
          </p>
          <p>
            We never touch rent, deposits or contracts. Pay those only once you are sure, and never
            to someone who rushes you.
          </p>
        </div>
      </section>
    </main>
  );
}

/** A phone's view during a live check: the tap is running and the number is held up. */
function Scene() {
  return (
    <figure className="scene" aria-label="A viewer answers a live check: the kitchen tap is running and they hold up the number 47 on paper.">
      <div className="scene__phone">
        <svg className="scene__room" viewBox="0 0 320 400" aria-hidden="true">
          <rect width="320" height="400" fill="#e9e2d1" />
          <rect y="270" width="320" height="130" fill="#d6ccb6" />
          <rect x="0" y="262" width="320" height="14" fill="#bfb293" />
          <g className="scene__window">
            <rect x="170" y="40" width="120" height="140" rx="4" fill="#fffdf8" />
            <rect x="178" y="48" width="104" height="124" fill="#9fb4ff" />
            <circle cx="252" cy="80" r="14" fill="var(--note)" />
            <path d="M178 150c20-18 40-18 60-4s34 10 44-2v28H178z" fill="#6f86f0" />
            <path d="M230 48v124M178 110h104" stroke="#fffdf8" strokeWidth="6" />
          </g>
          <g className="scene__tap">
            <rect x="40" y="250" width="110" height="20" rx="4" fill="#9a8f78" />
            <path d="M80 250v-40h34v14" fill="none" stroke="#6d6553" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            <path className="scene__water" d="M114 232v30" stroke="#4a6cff" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
        <span className="scene__brackets" aria-hidden="true" />
        <span className="scene__live">
          <span className="scene__dot" aria-hidden="true" /> Live check · 2:41
        </span>
        <span className="scene__hold">
          <Note code="47" size="large" />
        </span>
      </div>
      <figcaption className="scene__ask">
        <span className="scene__from">Tolu asked</span>
        Show the kitchen tap running
      </figcaption>
    </figure>
  );
}
