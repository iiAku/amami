import { DefaultNetworks, mockImplicitAddress } from "@amami/tezos";

import {
  type RawTzktDelegatorRewards,
  getCycleRewards,
  getDelegationPayout,
  getDelegationRewards,
  getRewardCycleTotal,
  getStakingFee,
  toRewardCycles,
} from "./rewards";

const network = DefaultNetworks[0];
const address = mockImplicitAddress(0).pkh;

const delegatorReward = (
  cycle: number,
  overrides: Partial<RawTzktDelegatorRewards> = {}
): RawTzktDelegatorRewards => ({
  bakerRewards: {
    attestationRewardsDelegated: 900_000,
    blockFees: 0,
    blockRewardsDelegated: 100_000,
    externalDelegatedBalance: 90_000_000,
    ownDelegatedBalance: 10_000_000,
  },
  cycle,
  delegatedBalance: 50_000_000,
  ...overrides,
});

describe("rewards", () => {
  describe("getDelegationRewards", () => {
    it("returns the delegator's share of the baker delegated rewards", () => {
      // 50 of 100 tez delegated to the baker, which earned 1 tez for delegation
      expect(getDelegationRewards(delegatorReward(10))).toBe(500_000);
    });

    it("returns 0 without baker rewards", () => {
      expect(getDelegationRewards(delegatorReward(10, { bakerRewards: null }))).toBe(0);
    });

    it("returns 0 when neither the account nor the baker delegated anything", () => {
      expect(getDelegationRewards(delegatorReward(10, { delegatedBalance: 0 }))).toBe(0);

      expect(
        getDelegationRewards(
          delegatorReward(10, {
            bakerRewards: { externalDelegatedBalance: 0, ownDelegatedBalance: 0 },
          })
        )
      ).toBe(0);
    });
  });

  describe("getStakingFee", () => {
    it("splits the received rewards into gross and baker fee", () => {
      expect(getStakingFee(250_000, 0.05)).toEqual({ fee: 13_157, gross: 263_157 });
    });

    it("charges no fee without an edge", () => {
      expect(getStakingFee(250_000, 0)).toEqual({ fee: 0, gross: 250_000 });
      expect(getStakingFee(250_000, 1)).toEqual({ fee: 0, gross: 250_000 });
    });

    it("keeps negative rewards from slashing", () => {
      expect(getStakingFee(-100_000, 0.05)).toEqual({ fee: 0, gross: -100_000 });
    });
  });

  describe("getDelegationPayout", () => {
    it("applies the baker fee to the estimated rewards", () => {
      expect(
        getDelegationPayout({
          delegatedBalance: 254_748_096,
          delegationFee: 0.05,
          minDelegation: 1,
          rewards: 17_717,
        })
      ).toEqual({ fee: 885, minDelegatedBalance: 1_000_000, payout: 16_832 });
    });

    it("pays nothing below the baker minimum delegation", () => {
      expect(
        getDelegationPayout({
          delegatedBalance: 746_957,
          delegationFee: 0.05,
          minDelegation: 1,
          rewards: 50,
        })
      ).toMatchObject({ payout: 0 });
    });
  });

  describe("toRewardCycles", () => {
    it("merges delegation and staking rewards of the same cycle, newest first", () => {
      const cycles = toRewardCycles(
        [delegatorReward(10), delegatorReward(9)],
        [{ cycle: 9, finalStake: 2_000_000, rewards: 250_000 }]
      );

      expect(cycles.map(cycle => cycle.cycle)).toEqual([10, 9]);
      expect(cycles[0]).toMatchObject({ delegationRewards: 500_000, stakingRewards: 0 });
      expect(cycles[1]).toMatchObject({
        delegationRewards: 500_000,
        stakedBalance: 2_000_000,
        stakingRewards: 250_000,
      });
    });

    it("includes cycles that only have staking rewards", () => {
      const [cycle] = toRewardCycles([], [{ cycle: 8, finalStake: 1_000, rewards: 300_000 }]);

      expect(cycle).toMatchObject({
        cycle: 8,
        delegatedBalance: 0,
        delegationRewards: 0,
        stakingRewards: 300_000,
      });
    });

    it("keeps negative staking rewards from slashing", () => {
      const [cycle] = toRewardCycles([], [{ cycle: 7, rewards: -100_000 }]);

      expect(getRewardCycleTotal(cycle)).toBe(-100_000);
    });
  });

  describe("getCycleRewards", () => {
    it("merges both rewards endpoints and trims the page", async () => {
      vi.spyOn(global, "fetch")
        .mockResolvedValueOnce({
          json: () =>
            Promise.resolve([delegatorReward(10), delegatorReward(9), delegatorReward(8)]),
        } as Response)
        .mockResolvedValueOnce({
          json: () => Promise.resolve([{ cycle: 9, rewards: 250_000 }]),
        } as Response);

      const { cycles, hasMore } = await getCycleRewards(address, network, { limit: 2 });

      expect(cycles.map(cycle => cycle.cycle)).toEqual([10, 9]);
      expect(hasMore).toBe(true);

      const [delegatorsUrl, stakersUrl] = vi.mocked(global.fetch).mock.calls.map(([url]) => url);
      expect(delegatorsUrl).toBe(
        `${network.tzktApiUrl}/v1/rewards/delegators/${address}?limit=2&sort.desc=cycle`
      );
      expect(stakersUrl).toBe(
        `${network.tzktApiUrl}/v1/rewards/stakers/${address}?limit=2&sort.desc=cycle`
      );
    });

    it("paginates older cycles through the cursor", async () => {
      vi.spyOn(global, "fetch").mockResolvedValue({
        json: () => Promise.resolve([]),
      } as Response);

      await getCycleRewards(address, network, { cursor: 123, limit: 5, maxCycle: 200 });

      expect(global.fetch).toHaveBeenCalledWith(
        `${network.tzktApiUrl}/v1/rewards/delegators/${address}?limit=5&offset.cr=123&sort.desc=cycle&cycle.lt=200`
      );
    });
  });
});
