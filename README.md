# See It First

Before you pay for a room in another city, a student who lives nearby visits it and shows it to you
live. Built for the Pi Next hackathon.

**Live app: https://seeitfirst-app.vercel.app** (open it in Pi Browser)

## Why

Students often pay for a room before they arrive, and scammers use that gap: copied photos, one room
shown to many people, "inspection fees" for flats that do not exist. A recorded video proves nothing.
What helps is a person who does not work for the agent, standing in the room now, doing what you ask.

## How it works

1. **Book.** The renter gives the area, the exact address, a daytime slot and up to five things to
   check, then pays the visit fee in Pi.
2. **Take it.** A student near campus takes the visit and confirms they are not the agent or
   landlord. Only they see the exact address, and only until the visit ends.
3. **Live checks.** At the flat, the renter sends checks such as "Show the kitchen tap running". Each
   comes with a two-digit number the viewer writes on paper and photographs in the room, within 3
   minutes. A copied photo cannot have that number on it.
4. **Report.** The viewer answers the five questions with photos, says whether the flat matches the
   advert, and notes water, power, noise and the road. The report says what was seen, never that a
   place is "safe". If other renters paid to see the same address in the last 60 days, it says how many, and
   whether their viewers found it matched. One room shown to many people is how the scam usually works.
5. **Paid.** The viewer is paid for going, whatever they find, even if they leave early for safety.
   If nobody takes the visit, or the viewer never comes, the renter gets their Pi back.

## How it looks

Each part of a visit has its own room: a green hallway to book, a blue window for live checks, a red
wall with the meter for the report. The rooms in `src/rooms` are our own 3D scenes. Type is Rethink
Sans, with Permanent Marker for the numbers on paper, both under the SIL Open Font License or Apache
License through Google Fonts.

## Design

- **Visit rules in one table.** `src/lib/rules.ts` lists every move a visit can make, from which
  states, and by whom. The server checks each request against it, and the screens use it to decide
  which buttons to show. Each move is one conditional `UPDATE`, so two viewers pressing "Take" at
  the same moment cannot both win.
- **Pi is the source of truth for money.** The visit fee is a user-to-app payment: the server checks
  the payer, visit and amount with Pi before approving, and marks a visit paid only when Pi accepts
  completion. Payouts and refunds are app-to-user payments, sent from the app wallet on Pi's test
  network (the only network Pi allows them on).
- **Fees cannot get lost.** If the renter signs and their phone dies, the server asks Pi what
  happened and opens the visit. If the visit was cancelled in the meantime, it refunds the fee.
- **Payouts cannot pay twice.** Each step of a payout is saved before the next. A retry first asks
  Pi, then the chain, whether the Pi was already sent. Only one worker may hold a payout at a time.
  Stuck payouts are retried when the visit is opened and by a daily job.
- **Privacy.** Photos are re-encoded on the phone, which drops location data, stored privately and
  served through signed links that expire. Addresses are deleted when a visit ends, photos 14 days
  later. A keyed hash of the address stays for up to 75 days, so that two bookings can be matched without
  keeping the place itself. Only a renter who has paid is told, and only a count. We ask Pi for the username only.
- **Practice mode** (`PI_MODE=practice`) stands in for Pi so the whole flow runs in any browser. It
  refuses to start in production.

## Run it

```sh
cp .env.example .env.local    # set DATABASE_URL and APP_SECRET
npm install
npm run db:migrate
npm run dev                   # practice mode: open two browsers, one renter and one viewer
```

Practice mode ignores the daylight rule, so you can try a visit at any hour.

Problem reports: `npm run moderate` lists them, and `npm run moderate ban <username>` stops someone
taking visits.

Checks: `npm run lint`, `npm run typecheck`, `npm test`. Set `TEST_DATABASE_URL` to an empty
Postgres database to run the service tests too. With it set, `npm run build && npm run e2e` takes a
visit from booking to payout in real browsers, in practice mode. It needs Playwright.

## Stack

Next.js 16, React 19, TypeScript, Postgres, Pi SDK and Platform API, Stellar's JavaScript SDK for Pi
payouts (Pi's chain runs Stellar's software).
