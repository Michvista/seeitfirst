import { z } from "zod";
import { MAX_QUESTIONS, SLOTS, type Slot } from "./rules";

const text = (field: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${field} is too short.`)
    .max(max, `${field} must be ${max} characters or fewer.`);

export const newVisitInput = z.object({
  area: text("The area", 3, 80),
  address: text("The address", 5, 200),
  date: z.iso.date("Pick a day for the visit."),
  slot: z.enum(Object.keys(SLOTS) as [Slot, ...Slot[]], "Pick a time of day."),
  questions: z
    .array(text("Each thing to check", 3, 140))
    .min(1, "Add at least one thing to check.")
    .max(MAX_QUESTIONS, `Add ${MAX_QUESTIONS} things to check at most.`),
});
export type NewVisitInput = z.infer<typeof newVisitInput>;

export const DOOR_ROLES = {
  agent: "An agent",
  landlord: "The landlord",
  caretaker: "A caretaker",
  tenant: "Someone living there now",
  nobody: "Nobody: the door was open or the key was left out",
  other: "Someone else",
  not_seen: "Nobody: I left before going in",
} as const;
export type DoorRole = keyof typeof DOOR_ROLES;

export const NOTE_TOPICS = {
  water: "Water",
  power: "Power",
  noise: "Noise",
  road: "The road and getting there",
} as const;

export const reportInput = z.object({
  sameAsAdvert: z.enum(["yes", "no", "not_sure"], "Say whether it matches the advert."),
  answers: z
    .array(
      z.object({
        text: z.string().trim().max(400, "Keep each answer to 400 characters."),
        photoId: z.uuid().nullable(),
      }),
    )
    .max(MAX_QUESTIONS),
  notes: z.object({
    water: z.string().trim().max(200).default(""),
    power: z.string().trim().max(200).default(""),
    noise: z.string().trim().max(200).default(""),
    road: z.string().trim().max(200).default(""),
  }),
  doorOpenedBy: z.enum(Object.keys(DOOR_ROLES) as [DoorRole, ...DoorRole[]], "Say who opened the door."),
  leftEarly: z.boolean().default(false),
});
export type ReportInput = z.infer<typeof reportInput>;

export const acceptInput = z.object({
  notConnected: z.literal(true, "Confirm you are not the agent or landlord, and do not know them."),
});

export const checkInput = z.object({ request: z.string().trim().max(140).optional() });
export const reasonInput = z.object({ reason: text("The reason", 3, 500) });
