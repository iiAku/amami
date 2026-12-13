import { mockMnemonicAccount } from "@amami/core";
import { useAccountRewards } from "@amami/data-polling";
import { type AmamiStore, addTestAccount, makeStore, networksActions } from "@amami/state";
import { MAINNET } from "@amami/tezos";

import { RewardsView } from "./RewardsView";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

vi.mock("@amami/data-polling", async () => ({
  ...(await vi.importActual("@amami/data-polling")),
  useAccountRewards: vi.fn(),
}));

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    MockIntersectionObserver.instances.push(this);
  }

  trigger() {
    this.callback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
}

const revealCards = () =>
  act(() => MockIntersectionObserver.instances.forEach(observer => observer.trigger()));

const rewardCycle = (cycle: number) => ({
  cycle,
  delegatedBalance: 1_000_000,
  delegationFee: 0,
  delegationPayout: 1_000,
  delegationRewards: 1_000,
  minDelegatedBalance: 0,
  stakedBalance: 0,
  stakingFee: 0,
  stakingRewards: 0,
  stakingRewardsGross: 0,
});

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
  store.dispatch(networksActions.setCurrent(MAINNET));
  vi.mocked(useAccountRewards).mockReturnValue(emptyResult);
  MockIntersectionObserver.instances = [];
  global.IntersectionObserver = MockIntersectionObserver as any;
});

describe("<RewardsView />", () => {
  it("shows a card with the rewards of every visible account", () => {
    addTestAccount(store, mockMnemonicAccount(1));
    addTestAccount(store, mockMnemonicAccount(2));

    render(<RewardsView />, { store });
    revealCards();

    expect(screen.getByTestId("account-filter")).toBeVisible();
    expect(screen.getAllByTestId("account-rewards-card")).toHaveLength(2);
    expect(screen.getAllByTestId("header")).toHaveLength(2);
    expect(screen.getAllByTestId("account-identifier")).toHaveLength(2);
    expect(screen.getAllByTestId("cycle-rewards-delegation")).toHaveLength(2);
    expect(screen.getAllByTestId("cycle-rewards-staking")).toHaveLength(2);
  });

  it("doesn't fetch the rewards of a card until it is visible", () => {
    addTestAccount(store, mockMnemonicAccount(1));

    render(<RewardsView />, { store });

    expect(useAccountRewards).toHaveBeenCalledWith(mockMnemonicAccount(1), {
      isEnabled: false,
      limit: 12,
    });

    revealCards();

    expect(useAccountRewards).toHaveBeenLastCalledWith(mockMnemonicAccount(1), {
      isEnabled: true,
      limit: 12,
    });
  });

  it("shows at most 4 rows per list without filter and all rows once an account is selected", async () => {
    addTestAccount(store, mockMnemonicAccount(1));
    addTestAccount(store, mockMnemonicAccount(2));
    vi.mocked(useAccountRewards).mockReturnValue({
      ...emptyResult,
      cycles: Array.from({ length: 6 }, (_, index) => rewardCycle(100 - index)),
    });
    const user = userEvent.setup();

    render(<RewardsView />, { store });
    revealCards();

    // 2 accounts * 2 lists * 4 preview rows
    expect(screen.getAllByTestId(/^reward-cycle-/)).toHaveLength(16);

    await act(() =>
      user.click(screen.getByTestId(`view-all-delegation-${mockMnemonicAccount(1).address.pkh}`))
    );

    expect(screen.getAllByTestId("account-rewards-card")).toHaveLength(1);
    expect(screen.getAllByTestId(/^reward-cycle-/)).toHaveLength(12);
    expect(screen.getByTestId("account-pill")).toBeVisible();
  });
});
