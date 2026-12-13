import {
  type BakerParameterHistoryEntry,
  type BakerParameters,
  type BakerStory,
} from "./types";

export const BAKING_BAD_API_URL = "https://api.baking-bad.org";

/**
 * Fetches the off-chain parameters of a baker. Returns null when the baker is
 * not registered in the Baking Bad registry.
 */
export const getBakerStory = async (address: string): Promise<BakerStory | null> => {
  const response = await fetch(`${BAKING_BAD_API_URL}/v3/story/${address}`);

  if (!response.ok) {
    return null;
  }

  return response.json();
};

// the history is sorted from the newest cycle to cycle 0, but we don't rely on
// the order: pick the closest entry that already applies
const getValueAtCycle = (
  entries: BakerParameterHistoryEntry[] | undefined,
  cycle: number,
  fallback: number
) => {
  let value = fallback;
  let bestCycle = -1;

  for (const entry of entries ?? []) {
    if (entry.cycle <= cycle && entry.cycle > bestCycle) {
      bestCycle = entry.cycle;
      value = entry.value;
    }
  }

  return value;
};

/**
 * Returns the baker parameters in effect at the given cycle.
 *
 * The fallbacks are the ones used by tzkt.io: a 100% delegation fee and no
 * minimum, so a baker missing from the registry never shows rewards it may not
 * pay.
 */
export const getBakerParametersAtCycle = (
  story: BakerStory | null,
  cycle: number
): BakerParameters => ({
  delegationFee: getValueAtCycle(story?.delegationFee, cycle, 1),
  minDelegation: getValueAtCycle(story?.delegationMinBalance, cycle, 0),
  stakingFee: getValueAtCycle(story?.stakingFee, cycle, 1),
});
