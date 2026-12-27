---
name: deslop
description: Remove machine-written habits from code, copy and UI in this repo before committing. Use after finishing a feature, when reviewing a diff, or when asked to deslop, clean up or tighten.
---

# Deslop

Review the diff against `main`. Fix what you find, keep behaviour the same, then run
`npm run lint && npm run typecheck && npm test`.

## Code

- Delete comments that repeat the code. Keep comments that explain why.
- Delete `try/catch` that only logs or rethrows, and checks for states the types rule out.
- No `any`, no non-null `!`, no casts to silence the compiler, no `else` after `return`.
- Every change to a visit goes through `src/lib/rules.ts`. Never check a status by hand in a screen.
- Money is only ever marked done after Pi says so. An outage must never look like a payment.
- Match the names already used here: visit, renter, viewer, live check, report, payout, refund.

## Copy

- Plain words a nervous student understands on a phone. Short sentences, active voice.
- Never call a flat safe, verified or real. A report says what one person saw.
- Say "test Pi" while payments run on Pi's test network.
- Cut: seamless, effortless, empower, unlock, robust, leverage, simply, just.
- Buttons say what they do: "Take this visit", not "Continue".

## UI

- The sticky note with a number is the proof. It appears wherever a live check does.
- Colours, sizes and fonts come from the variables in `globals.css`. No Pi purple or gold.
- No gradients for decoration, glass, glow, or icons that say nothing.
- Every animation sits inside `prefers-reduced-motion: no-preference`.
- Check 375px first, then 1280px, keyboard focus, and reduced motion.
