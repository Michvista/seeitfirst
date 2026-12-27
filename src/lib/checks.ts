import { CHECK_MINUTES } from "./rules";

// Things only someone standing in the flat can show. The number on paper proves it is now.
export const CHECK_PROMPTS = [
  "Show the kitchen tap running",
  "Show the view from the main window",
  "Switch on a light and show the switch",
  "Show the toilet and the shower in one photo",
  "Open the front door and show it from inside",
  "Show the ceiling in the bedroom",
  "Show the electricity meter",
];

type Random = () => number;

const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.floor(random() * items.length)];

/** A two-digit number, not used before in this visit and without a repeated digit. */
export function newCode(used: readonly string[], random: Random = Math.random): string {
  const options: string[] = [];
  for (let n = 12; n <= 98; n++) {
    const code = String(n);
    if (code[0] !== code[1] && !code.includes("0") && !used.includes(code)) options.push(code);
  }
  return pick(options, random);
}

export function newCheck(
  asked: { instruction: string; code: string }[],
  request: string | undefined,
  now: Date,
  random: Random = Math.random,
) {
  const unused = CHECK_PROMPTS.filter((p) => !asked.some((a) => a.instruction === p));
  const instruction = request?.trim() || pick(unused.length ? unused : CHECK_PROMPTS, random);
  return {
    instruction,
    code: newCode(
      asked.map((a) => a.code),
      random,
    ),
    dueAt: new Date(now.getTime() + CHECK_MINUTES * 60_000),
  };
}

export const isLate = (dueAt: Date, answeredAt: Date | null, now: Date) =>
  (answeredAt ?? now).getTime() > dueAt.getTime();
