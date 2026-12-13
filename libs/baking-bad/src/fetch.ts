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

// the history is sorted from the newest cycle to cycle 0, so the first entry
// that already applies is the one in effect
const getValueAtCycle = (
  entries: BakerParameterHistoryEntry[] | undefined,
  cycle: number,
  fallback: number
) => entries?.find(entry => entry.cycle <= cycle)?.value ?? fallback;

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
