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
- Delete helpers, options and exports with one caller or none, unless they name a real idea.
- No `any`, no casts to silence the compiler, no `else` after `return`.
- An outage must never look like an answer. Failed requests throw; only a 404 means "not found".
- Match the names already used here: payment, recipient, memo, claim file, claim.

## Copy

- Plain words a worried person understands on a phone. Short sentences, active voice.
- Say what happened, then what to do. No apologies, no exclamation marks, no emoji.
- Cut: seamless, effortless, empower, unlock, robust, leverage, simply, just, "not only X but Y",
  and lists of three made up for rhythm.
- Never promise money back. Never guess an exchange's steps. Keep the limits next to any number.
- Buttons say what they do: "Make a claim file", not "Continue".

## UI

- A payment is a parcel, and the memo is its label. `Parcel` shows the state on every screen: blank,
  memo, signed, refused, or no parcel at all.
- Panel colour follows the state: orange for a missing memo, green for a memo or signature, dark for
  danger, plain when there is nothing to show. Details go in white cards beside it.
- No gradients, glass, glow, uppercase labels above headings, or decorative icons.
- Motion tells the parcel story: it drops in, the label thumps when it changes, a tick draws
  itself. Every animation sits inside `prefers-reduced-motion: no-preference`, and the page must
  be complete with all of it switched off.
- Colours, sizes and fonts come from the variables in `globals.css`.
- Check 375px and 1280px, keyboard focus, and reduced motion.
