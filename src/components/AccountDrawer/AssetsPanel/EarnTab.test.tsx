import { Tabs } from "@amami/components";
import {
  mockMnemonicAccount,
  mockMultisigAccount,
  mockNativeMultisigAccount,
  rawAccountFixture,
} from "@amami/core";
import { useAccountRewards } from "@amami/data-polling";
import { type AmamiStore, addTestAccount, assetsSlice, makeStore } from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";

import { EarnTab } from "./EarnTab";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

vi.mock("@amami/data-polling", async () => ({
  ...(await vi.importActual("@amami/data-polling")),
  useAccountRewards: vi.fn(),
}));

const isAccountRevealedOnChainMock = vi.hoisted(() => vi.fn());

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealedOnChain: isAccountRevealedOnChainMock,
}));

const { updateAccountStates, updateBakers, updateUnstakeRequests } = assetsSlice.actions;
const account = mockMnemonicAccount(0);

let store: AmamiStore;

const openSection = async (section: "delegation" | "staking") => {
  const user = userEvent.setup();
  await act(() => user.click(screen.getByTestId(`rewards-section-${section}`)));
};

beforeEach(() => {
  store = makeStore();
  isAccountRevealedOnChainMock.mockReset().mockResolvedValue(false);
  vi.mocked(useAccountRewards).mockReturnValue({
    cycles: [],
    hasMoreCycles: false,
    isFirstLoad: false,
    isLoadingMoreCycles: false,
    loadMoreCycles: vi.fn(),
  });
});

describe("<EarnTab />", () => {
  describe("delegation section", () => {
    describe("when not delegating", () => {
      it("shows an empty state", () => {
        render(<EarnTab account={account} />, { store });

        expect(screen.getByTestId("delegation-status")).toHaveTextContent("Inactive");

        expect(screen.getByRole("button", { name: "Delegate" })).toBeVisible();
        expect(screen.getByRole("button", { name: "Delegate" })).toBeEnabled();

        expect(screen.queryByTestId("end-delegation-button")).not.toBeInTheDocument();
        expect(screen.queryByTestId("change-delegation-button")).not.toBeInTheDocument();

        expect(screen.getByRole("link", { name: /View Bakers/ })).toBeVisible();
      });

      it("disables Delegate for a native multisig without proof", async () => {
        const native = mockNativeMultisigAccount(0, { proof: undefined });
        addTestAccount(store, native);
        render(<EarnTab account={native} />, { store });

        const delegate = screen.getByRole("button", { name: "Delegate" });
        await waitFor(() => expect(delegate).toBeDisabled());
        expect(
          await screen.findByTestId("native-multisig-delegation-blocked-hint")
        ).toHaveTextContent("Complete the multisig setup before sending operations.");
        expect(isAccountRevealedOnChainMock).toHaveBeenCalledWith(
          native.address.pkh,
          expect.anything()
        );
        expect(screen.queryByTestId("native-multisig-setup-wizard")).not.toBeInTheDocument();
      });

      it('opens delegation form on "Delegate" button click', async () => {
        const user = userEvent.setup();
        render(<EarnTab account={account} />, { store });

        await act(() => user.click(screen.getByRole("button", { name: "Delegate" })));

        expect(screen.getByRole("heading", { name: "Delegation" })).toBeVisible();

        await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

        expect(screen.getByTestId("delegate-form")).toBeVisible();
      });
    });

    describe("when delegating", () => {
      const baker = {
        address: mockImplicitAddress(2).pkh,
        name: "Baker name",
        stakingBalance: 234798273,
      };
      const accountState = rawAccountFixture({
        address: account.address.pkh,
        balance: 33200000000,
        stakedBalance: 1234,
        delegate: baker,
      });

      beforeEach(() => addTestAccount(store, account));

      it("displays delegation data", () => {
        store.dispatch(updateAccountStates([accountState]));
        store.dispatch(updateBakers([baker]));

        render(<EarnTab account={account} />, { store });

        expect(screen.getByTestId("delegation-status")).toHaveTextContent("Active");
        expect(screen.getByTestId("current-baker")).toBeVisible();

        expect(screen.queryByRole("button", { name: "Delegate" })).not.toBeInTheDocument();

        expect(screen.getByTestId("end-delegation-button")).toBeVisible();
        expect(screen.getByTestId("change-delegation-button")).toBeVisible();

        expect(screen.queryByRole("link", { name: /View Bakers/ })).not.toBeInTheDocument();
      });

      it('opens undelegation form on "End Delegation" button click', async () => {
        store.dispatch(updateAccountStates([rawAccountFixture(accountState)]));
        store.dispatch(updateBakers([baker]));
        const user = userEvent.setup();

        render(<EarnTab account={account} />, { store });

        await act(() => user.click(screen.getByTestId("end-delegation-button")));

        expect(screen.getByTestId("undelegate-form")).toBeVisible();
      });

      it('opens delegation form on "Change Baker" button click', async () => {
        store.dispatch(updateAccountStates([accountState]));
        store.dispatch(updateBakers([baker]));

        const user = userEvent.setup();
        render(<EarnTab account={account} />, { store });

        await act(() => user.click(screen.getByTestId("change-delegation-button")));

        expect(screen.getByRole("heading", { name: "Important Notice" })).toBeVisible();

        await act(() => user.click(screen.getByRole("button", { name: "I understand" })));

        expect(screen.getByTestId("delegate-form")).toBeVisible();
      });
    });
  });

  describe("staking section", () => {
    it("shows the staked balance and disables the actions without a baker", async () => {
      render(<EarnTab account={account} />, { store });

      await openSection("staking");

      expect(screen.getByTestId("staked-balance")).toHaveTextContent("0 ꜩ");
      expect(screen.getByRole("button", { name: "Stake" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Unstake" })).toBeDisabled();
    });

    describe("when delegating", () => {
      const baker = {
        address: mockImplicitAddress(2).pkh,
        name: "Baker name",
        stakingBalance: 234798273,
      };

      beforeEach(() => {
        addTestAccount(store, account);
        store.dispatch(
          updateAccountStates([
            rawAccountFixture({
              address: account.address.pkh,
              delegate: baker,
              stakedBalance: 1234,
            }),
          ])
        );
        store.dispatch(updateBakers([baker]));
      });

      it("enables the stake and unstake actions", async () => {
        render(<EarnTab account={account} />, { store });

        await openSection("staking");

        expect(screen.getByTestId("staked-balance")).toHaveTextContent("0.001234 ꜩ");
        expect(screen.getByTestId("current-baker")).toBeVisible();
        expect(screen.getByRole("button", { name: "Stake" })).toBeEnabled();
        expect(screen.getByRole("button", { name: "Unstake" })).toBeEnabled();
      });

      it("disables the unstake button when the account has no staked balance", async () => {
        store.dispatch(updateAccountStates([rawAccountFixture({ address: account.address.pkh })]));

        render(<EarnTab account={account} />, { store });

        await openSection("staking");

        expect(screen.getByRole("button", { name: "Unstake" })).toBeDisabled();
      });
    });

    describe("contract multisig account", () => {
      const multisig = mockMultisigAccount(0);
      const baker = {
        address: mockImplicitAddress(2).pkh,
        name: "Baker name",
        stakingBalance: 234798273,
      };

      beforeEach(() => {
        store.dispatch(
          updateAccountStates([
            rawAccountFixture({
              address: multisig.address.pkh,
              delegate: baker,
              stakedBalance: 1234,
            }),
          ])
        );
        store.dispatch(updateBakers([baker]));
        store.dispatch(
          updateUnstakeRequests([
            {
              amount: 123,
              cycle: 1,
              status: "finalizable",
              staker: { address: multisig.address.pkh },
            },
          ])
        );
      });

      it("explains that contract multisigs cannot stake", async () => {
        render(<EarnTab account={multisig} />, { store });

        await openSection("staking");

        expect(screen.getByTestId("contract-multisig-staking-message")).toHaveTextContent(
          "Contract-based multisig accounts are originated accounts (KT1) and cannot stake tez."
        );
        expect(screen.queryByRole("button", { name: "Stake" })).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Unstake" })).not.toBeInTheDocument();
        expect(screen.queryByText("Pending Unstake")).not.toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Finalize" })).not.toBeInTheDocument();
        expect(screen.queryByTestId("rewards-history")).not.toBeInTheDocument();
      });

      it("still allows delegating and shows delegation rewards", async () => {
        render(<EarnTab account={multisig} />, { store });

        expect(screen.getByTestId("delegation-status")).toHaveTextContent("Active");
        expect(screen.getByTestId("end-delegation-button")).toBeVisible();
        expect(screen.getByTestId("rewards-history")).toBeVisible();
      });
    });
  });

  describe("rewards history", () => {
    it("enables the rewards queries only when the earn tab is active", () => {
      const { unmount } = render(<EarnTab account={account} />, { store });

      expect(useAccountRewards).toHaveBeenLastCalledWith(account, {
        isEnabled: false,
        limit: 5,
      });
      unmount();

      render(
        <Tabs.Root defaultValue="earn">
          <EarnTab account={account} />
        </Tabs.Root>,
        { store }
      );

      expect(useAccountRewards).toHaveBeenLastCalledWith(account, {
        isEnabled: true,
        limit: 5,
      });
    });

    it("shows the rewards per cycle", () => {
      vi.mocked(useAccountRewards).mockReturnValue({
        cycles: [
          {
            cycle: 10,
            delegatedBalance: 1_000_000,
            delegationFee: 0,
            delegationPayout: 500_000,
            delegationRewards: 500_000,
            minDelegatedBalance: 0,
            stakedBalance: 0,
            stakingFee: 0,
            stakingRewards: 0,
            stakingRewardsGross: 0,
          },
        ],
        hasMoreCycles: false,
        isFirstLoad: false,
        isLoadingMoreCycles: false,
        loadMoreCycles: vi.fn(),
      });

      render(<EarnTab account={account} />, { store });

      expect(screen.getByTestId("rewards-history")).toBeVisible();
      expect(screen.getByTestId("reward-cycle-10")).toHaveTextContent("Cycle 10");
      expect(screen.getByText("+0.5 ꜩ")).toBeVisible();
    });

    it("links to the rewards page", () => {
      render(<EarnTab account={account} />, { store });

      expect(screen.getByRole("link", { name: /View All/ })).toHaveAttribute(
        "href",
        `#/rewards?accounts=${account.address.pkh}`
      );
    });
  });
});
