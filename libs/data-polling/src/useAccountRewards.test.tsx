import { getBakerStory } from "@amami/baking-bad";
import { mockMnemonicAccount } from "@amami/core";
import { addTestAccount, makeStore, networksActions } from "@amami/state";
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

const rewardCycle = (cycle: number, rewards: number): RewardCycle => ({
  cycle,
  baker,
  delegatedBalance: 10_000_000,
  delegationFee: 0,
  delegationPayout: 0,
  delegationRewards: rewards,
  minDelegatedBalance: 0,
  stakedBalance: 0,
  stakingRewards: 0,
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
  });
});

describe("useAccountRewards", () => {
  it("hides cycles without rewards and applies the baker parameters", async () => {
    vi.mocked(getCycleRewards).mockResolvedValue({
      cycles: [rewardCycle(3, 0), rewardCycle(2, 500_000)],
      hasMore: false,
    });

    const { result } = renderHook(() => useAccountRewards(account, { limit: 2 }), {
      store: makeTestStore(),
    });

    await waitFor(() =>
      expect(result.current.cycles).toEqual([
        expect.objectContaining({
          cycle: 2,
          delegationFee: 25_000,
          delegationPayout: 475_000,
          minDelegatedBalance: 1_000_000,
        }),
      ])
    );
    expect(getBakerStory).toHaveBeenCalledWith(baker.address);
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
    expect(getCycleRewards).toHaveBeenLastCalledWith(account.address.pkh, MAINNET, {
      cursor: 3,
      limit: 1,
    });
  });
});
