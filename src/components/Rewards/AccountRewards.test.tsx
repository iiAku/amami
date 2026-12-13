import { mockMnemonicAccount, rawAccountFixture } from "@amami/core";
import { useAccountRewards } from "@amami/data-polling";
import { type AmamiStore, assetsSlice, makeStore } from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";

import { AccountRewards } from "./AccountRewards";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

vi.mock("@amami/data-polling", async () => ({
  ...(await vi.importActual("@amami/data-polling")),
  useAccountRewards: vi.fn(),
}));

const account = mockMnemonicAccount(0);
const delegate = {
  address: mockImplicitAddress(2).pkh,
  name: "Baker name",
  stakingBalance: 1,
};

const delegationCycle = {
  cycle: 10,
  delegatedBalance: 1_000_000,
  delegationFee: 25_000,
  delegationPayout: 475_000,
  delegationRewards: 500_000,
  minDelegatedBalance: 0,
  stakedBalance: 0,
  stakingFee: 0,
  stakingRewards: 0,
  stakingRewardsGross: 0,
};
const stakingCycle = {
  cycle: 9,
  delegatedBalance: 0,
  delegationFee: 0,
  delegationPayout: 0,
  delegationRewards: 0,
  minDelegatedBalance: 0,
  stakedBalance: 1_000_000,
  stakingFee: 12_500,
  stakingRewards: 250_000,
  stakingRewardsGross: 262_500,
};

const emptyResult = {
  cycles: [],
  hasMoreCycles: false,
  isFirstLoad: false,
  isLoadingMoreCycles: false,
  loadMoreCycles: vi.fn(),
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.mocked(useAccountRewards).mockReturnValue(emptyResult);
});

describe("<AccountRewards />", () => {
  it("shows a skeleton while loading", () => {
    vi.mocked(useAccountRewards).mockReturnValue({ ...emptyResult, isFirstLoad: true });

    render(<AccountRewards account={account} />, { store });

    expect(screen.getByTestId("rewards-skeleton")).toBeVisible();
  });

  it("asks the user to delegate when the account has no baker", () => {
    render(<AccountRewards account={account} />, { store });

    expect(
      screen.getByText("Delegate or stake to start earning rewards.")
    ).toBeInTheDocument();
  });

  it("shows the empty state when the account has a baker", () => {
    store.dispatch(
      assetsSlice.actions.updateAccountStates([
        rawAccountFixture({ address: account.address.pkh, delegate }),
      ])
    );

    render(<AccountRewards account={account} />, { store });

    expect(
      screen.getByText("Rewards from delegation and staking will appear here.")
    ).toBeInTheDocument();
  });

  it("renders the rewards per cycle", () => {
    vi.mocked(useAccountRewards).mockReturnValue({
      ...emptyResult,
      cycles: [delegationCycle, stakingCycle],
    });

    render(<AccountRewards account={account} />, { store });

    expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("+0.475 ꜩ");
    expect(screen.getByTestId("reward-cycle-9")).toHaveTextContent("+0.25 ꜩ");
  });

  describe("when a section is selected", () => {
    beforeEach(() => {
      vi.mocked(useAccountRewards).mockReturnValue({
        ...emptyResult,
        cycles: [delegationCycle, stakingCycle],
      });
    });

    it("shows only delegation rewards with their fee", () => {
      render(<AccountRewards account={account} section="delegation" />, { store });

      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("+0.475 ꜩ");
      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("fee 0.025 ꜩ");
      expect(screen.getByTestId("reward-cycle-9")).toHaveTextContent("+0 ꜩ");
    });

    it("explains why a cycle below the baker minimum pays nothing", () => {
      vi.mocked(useAccountRewards).mockReturnValue({
        ...emptyResult,
        cycles: [
          {
            ...delegationCycle,
            delegatedBalance: 500_000,
            delegationFee: 0,
            delegationPayout: 0,
            minDelegatedBalance: 1_000_000,
          },
        ],
      });

      render(<AccountRewards account={account} section="delegation" />, { store });

      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("+0 ꜩ");
      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent(
        "Delegated 0.5 ꜩ · fee 0 ꜩ · below min 1 ꜩ"
      );
    });

    it("shows only staking rewards", () => {
      render(<AccountRewards account={account} section="staking" />, { store });

      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("+0 ꜩ");
      expect(screen.getByTestId("reward-cycle-9")).toHaveTextContent("+0.25 ꜩ");
      expect(screen.getByTestId("reward-cycle-9")).toHaveTextContent("Staked 1 ꜩ · fee 0.0125 ꜩ");
    });
  });

  it("loads more cycles", async () => {
    const loadMoreCycles = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useAccountRewards).mockReturnValue({
      ...emptyResult,
      cycles: [delegationCycle],
      hasMoreCycles: true,
      loadMoreCycles,
    });
    const user = userEvent.setup();

    render(<AccountRewards account={account} />, { store });

    await user.click(screen.getByRole("button", { name: "Show more" }));

    expect(loadMoreCycles).toHaveBeenCalledTimes(1);
  });

  it("limits the shown rows with displayLimit", () => {
    vi.mocked(useAccountRewards).mockReturnValue({
      ...emptyResult,
      cycles: [delegationCycle, stakingCycle],
    });

    render(<AccountRewards account={account} displayLimit={1} />, { store });

    expect(screen.getByTestId("reward-cycle-10")).toBeInTheDocument();
    expect(screen.queryByTestId("reward-cycle-9")).not.toBeInTheDocument();
  });

  it("loads the next page when the sentinel becomes visible", () => {
    class MockIntersectionObserver {
      static instance: MockIntersectionObserver | undefined;
      callback: IntersectionObserverCallback;
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();

      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        MockIntersectionObserver.instance = this;
      }

      trigger() {
        this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver
        );
      }
    }

    const original = global.IntersectionObserver;
    global.IntersectionObserver = MockIntersectionObserver as any;

    try {
      const loadMoreCycles = vi.fn().mockResolvedValue(undefined);
      vi.mocked(useAccountRewards).mockReturnValue({
        ...emptyResult,
        cycles: [delegationCycle],
        hasMoreCycles: true,
        loadMoreCycles,
      });

      render(<AccountRewards account={account} autoLoadMore />, { store });

      expect(screen.getByTestId("rewards-sentinel")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();

      act(() => MockIntersectionObserver.instance?.trigger());

      expect(loadMoreCycles).toHaveBeenCalledTimes(1);
    } finally {
      global.IntersectionObserver = original;
    }
  });
});
