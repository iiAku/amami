import { getBakerStory } from "@amami/baking-bad";
import { mockMnemonicAccount } from "@amami/core";
import { addTestAccount, assetsSlice, makeStore, networksActions } from "@amami/state";
import { MAINNET, mockImplicitAddress } from "@amami/tezos";
import { type RewardCycle, getCycleRewards } from "@amami/tzkt";

import { act, renderHook, waitFor } from "./testUtils";
import { useAccountRewards } from "./useAccountRewards";

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCycleRewards: vi.fn(),
}));

vi.mock("@amami/baking-bad", async () => ({
  ...(await vi.importActual("@amami/baking-bad")),
  getBakerStory: vi.fn(),
}));

const account = mockMnemonicAccount(0);
const baker = { address: mockImplicitAddress(2).pkh };

const rewardCycle = (
  cycle: number,
  rewards: number,
  stakingRewards = 0
): RewardCycle => ({
  cycle,
  baker,
  delegatedBalance: 10_000_000,
  delegationFee: 0,
  delegationPayout: 0,
  delegationRewards: rewards,
  minDelegatedBalance: 0,
  stakedBalance: 0,
  stakingFee: 0,
  stakingRewards,
  stakingRewardsGross: stakingRewards,
});

const makeTestStore = () => {
  const store = makeStore();
  addTestAccount(store, account);
  store.dispatch(networksActions.setCurrent(MAINNET));

  return store;
};

beforeEach(() => {
  vi.mocked(getCycleRewards).mockResolvedValue({ cycles: [], hasMore: false });
  vi.mocked(getBakerStory).mockResolvedValue({
    address: baker.address,
    delegationFee: [{ cycle: 0, value: 0.05 }],
    delegationMinBalance: [{ cycle: 0, value: 1 }],
    stakingFee: [{ cycle: 0, value: 0.1 }],
  });
});

describe("useAccountRewards", () => {
  it("keeps cycles without rewards and applies the baker parameters", async () => {
    vi.mocked(getCycleRewards).mockResolvedValue({
      cycles: [rewardCycle(3, 0), rewardCycle(2, 500_000, 250_000)],
      hasMore: false,
    });
    const store = makeTestStore();
    store.dispatch(assetsSlice.actions.updateBlock({ level: 100, cycle: 200 }));

    const { result } = renderHook(() => useAccountRewards(account, { limit: 2 }), { store });

    await waitFor(() => expect(result.current.cycles).toHaveLength(2));
    expect(result.current.cycles[0]).toMatchObject({ cycle: 3, delegationPayout: 0 });
    expect(result.current.cycles[1]).toMatchObject({
      cycle: 2,
      delegationFee: 25_000,
      delegationPayout: 475_000,
      minDelegatedBalance: 1_000_000,
      stakingFee: 27_777,
      stakingRewardsGross: 277_777,
    });
    expect(getBakerStory).toHaveBeenCalledWith(baker.address);
    expect(getCycleRewards).toHaveBeenCalledWith(account.address.pkh, MAINNET, {
      cursor: undefined,
      limit: 2,
      maxCycle: 200,
    });
  });

  it("doesn't fetch while disabled", () => {
    const { result } = renderHook(() => useAccountRewards(account, { isEnabled: false }), {
      store: makeTestStore(),
    });

    expect(result.current.isFirstLoad).toBe(false);
    expect(getCycleRewards).not.toHaveBeenCalled();
  });

  it("loads older cycles with a cursor", async () => {
    vi.mocked(getCycleRewards)
      .mockResolvedValueOnce({ cycles: [rewardCycle(3, 1)], hasMore: true })
      .mockResolvedValueOnce({
        cycles: [rewardCycle(2, 1), rewardCycle(1, 1)],
        hasMore: false,
      });

    const { result } = renderHook(() => useAccountRewards(account, { limit: 1 }), {
      store: makeTestStore(),
    });

    await waitFor(() => expect(result.current.hasMoreCycles).toBe(true));

    await act(() => result.current.loadMoreCycles());

    await waitFor(() =>
      expect(result.current.cycles.map(cycle => cycle.cycle)).toEqual([3, 2, 1])
    );
    expect(getCycleRewards).toHaveBeenLastCalledWith(
      account.address.pkh,
      MAINNET,
      expect.objectContaining({ cursor: 3, limit: 1 })
    );
  });
});
