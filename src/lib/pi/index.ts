import "server-only";
import { config } from "../config";
import { piChain } from "./chain";
import { piPlatform } from "./platform";
import { practiceChain, practicePlatform } from "./practice";
import type { PiChain, PiPlatform } from "./types";

let override: { platform: PiPlatform; chain: PiChain } | undefined;

/** Tests swap in their own Pi. */
export function usePiForTests(platform: PiPlatform, chain: PiChain) {
  override = { platform, chain };
}

export function pi(): { platform: PiPlatform; chain: PiChain } {
  if (override) return override;
  const { PI_MODE, PI_API_KEY, PI_WALLET_SEED } = config();
  if (PI_MODE === "practice") return { platform: practicePlatform, chain: practiceChain };
  return { platform: piPlatform(PI_API_KEY ?? ""), chain: piChain(PI_WALLET_SEED) };
}
