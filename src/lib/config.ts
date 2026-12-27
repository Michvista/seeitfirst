import "server-only";
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is not set"),
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters"),
  // practice: no Pi at all, for building and testing. sandbox: Pi's sandbox. live: Pi Browser.
  PI_MODE: z.enum(["practice", "sandbox", "live"]).default("practice"),
  PI_API_KEY: z.string().optional(),
  // The app wallet's secret seed. Needed only to pay viewers and refund renters.
  PI_WALLET_SEED: z.string().optional(),
  VISIT_PRICE: z.coerce.number().positive().max(100).default(2),
  CRON_SECRET: z.string().optional(),
  PI_VALIDATION_KEY: z.string().optional(),
});

export type Config = z.infer<typeof schema>;

let cached: Config | undefined;

export function config(): Config {
  if (cached) return cached;
  const parsed = schema.parse(process.env);
  if (parsed.PI_MODE === "practice" && process.env.VERCEL_ENV === "production") {
    throw new Error("Practice mode fakes Pi payments and must never run in production");
  }
  if (parsed.PI_MODE !== "practice" && !parsed.PI_API_KEY) {
    throw new Error("PI_API_KEY is needed outside practice mode");
  }
  cached = parsed;
  return parsed;
}
