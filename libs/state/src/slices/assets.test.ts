import { mockTokenTransaction, rawAccountFixture, tokenTransferFixture } from "@amami/core";
import { hedgehoge } from "@amami/test-utils";
import { MAINNET, SHADOWNET, mockImplicitAddress } from "@amami/tezos";

import { accountsActions } from "./accounts/accounts";
import { assetsSlice } from "./assets";
import { type AmamiStore, makeStore } from "../store";

const {
  actions: {
    updateBlock,
    updateUnstakeRequests,
    removeAccountsData,
    updateAccountStates,
    updateTokenBalance,
    updateTokenTransfers,
  },
} = assetsSlice;

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("assetsSlice", () => {
  it("is initialized with empty state", () => {
    expect(store.getState().assets).toEqual({
      accountStates: {},
      transfers: { tokens: {} },
      conversionRate: undefined,
      bakers: [],
      block: {},
      refetchTrigger: 0,
      lastTimeUpdated: null,
      isLoading: false,
      isInitialized: false,
    });
  });

  it("resets state on reset", () => {
    store.dispatch(
      updateAccountStates([
        rawAccountFixture({
          address: "bar",
          balance: 44,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: null,
        }),
        rawAccountFixture({
          address: "baz",
          balance: 55,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: null,
        }),
      ])
    );
    store.dispatch(updateTokenBalance([hedgehoge(mockImplicitAddress(0))]));

    store.dispatch(accountsActions.reset());

    expect(store.getState().assets).toEqual({
      accountStates: {},
      transfers: { tokens: {} },
      bakers: [],
      conversionRate: undefined,
      block: {},
      refetchTrigger: 0,
      lastTimeUpdated: null,
      isLoading: false,
      isInitialized: false,
    });
  });

  test("updateAccountStates", () => {
    store.dispatch(
      updateAccountStates([
        rawAccountFixture({
          address: "foo",
          balance: 4391,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: { address: "foo" },
        }),
        rawAccountFixture({
          address: "baz",
          balance: 9595,
          stakedBalance: 1234,
          unstakedBalance: 4321,
          delegate: null,
        }),
      ])
    );

    expect(store.getState().assets.accountStates).toEqual({
      foo: {
        balance: 3947,
        stakedBalance: 123,
        delegate: { address: "foo" },
      },
      baz: {
        balance: 4040,
        stakedBalance: 1234,
        delegate: null,
      },
    });
  });

  test("updateBlock", () => {
    store.dispatch(updateBlock({ level: 123, cycle: 321 }));

    expect(store.getState().assets.block).toEqual({ level: 123, cycle: 321 });
  });

  test("updateUnstakeRequests", () => {
    store.dispatch(
      updateUnstakeRequests([
        {
          staker: { address: "foo" },
          amount: 123,
          cycle: 5,
          status: "finalizable",
        },
        {
          staker: { address: "foo" },
          amount: 123,
          cycle: 1,
          status: "finalizable",
        },
        {
          staker: { address: "bar" },
          amount: 321,
          cycle: 1,
          status: "finalizable",
        },
      ])
    );

    expect(store.getState().assets.accountStates).toEqual({
      foo: {
        unstakeRequests: [
          { amount: 123, cycle: 1, status: "finalizable" },
          { amount: 123, cycle: 5, status: "finalizable" }, // older comes last
        ],
      },
      bar: { unstakeRequests: [{ amount: 321, cycle: 1, status: "finalizable" }] },
    });
  });

  test("updateTokenBalance", () => {
    store.dispatch(updateTokenBalance([hedgehoge(mockImplicitAddress(0))]));

    expect(store.getState().assets).toEqual({
      accountStates: {
        [mockImplicitAddress(0).pkh]: {
          tokens: [
            {
              balance: "10000000000",
              contract: "KT1G1cCRNBgQ48mVDjopHjEmTN5Sbtar8nn9",
              tokenId: "0",
              lastLevel: 1477579,
            },
          ],
        },
      },
      conversionRate: undefined,
      bakers: [],
      transfers: { tokens: {} },
      block: {},
      refetchTrigger: 0,
      lastTimeUpdated: null,
      isLoading: false,
      isInitialized: false,
    });
  });

  describe("updateTokenTransfers", () => {
    test("groups transfers by transaction and network", () => {
      store.dispatch(
        updateTokenTransfers({
          network: MAINNET.name,
          transfers: [mockTokenTransaction(1), mockTokenTransaction(2)],
        })
      );

      expect(store.getState().assets.transfers.tokens).toEqual({
        mainnet: {
          101: [mockTokenTransaction(1)],
          102: [mockTokenTransaction(2)],
        },
      });

      store.dispatch(
        updateTokenTransfers({ network: MAINNET.name, transfers: [mockTokenTransaction(4)] })
      );

      expect(store.getState().assets.transfers.tokens).toEqual({
        mainnet: {
          101: [mockTokenTransaction(1)],
          102: [mockTokenTransaction(2)],
          104: [mockTokenTransaction(4)],
        },
      });
    });

    test("stores multiple transfers for the same transaction sorted by id", () => {
      const first = tokenTransferFixture({ id: 2, transactionId: 101 });
      const second = tokenTransferFixture({ id: 1, transactionId: 101 });

      store.dispatch(
        updateTokenTransfers({ network: MAINNET.name, transfers: [first, second] })
      );

      expect(store.getState().assets.transfers.tokens.mainnet?.[101]).toEqual([second, first]);
    });

    test("merges transfers without duplicating them", () => {
      const transfer = tokenTransferFixture({ id: 1, transactionId: 101 });

      store.dispatch(
        updateTokenTransfers({ network: MAINNET.name, transfers: [transfer] })
      );
      store.dispatch(
        updateTokenTransfers({ network: MAINNET.name, transfers: [transfer] })
      );

      expect(store.getState().assets.transfers.tokens.mainnet?.[101]).toEqual([transfer]);
    });

    test("ignores transfers without a transaction id", () => {
      store.dispatch(
        updateTokenTransfers({
          network: MAINNET.name,
          transfers: [tokenTransferFixture({ id: 1, transactionId: undefined })],
        })
      );

      expect(store.getState().assets.transfers.tokens).toEqual({});
    });

    test("keeps transfers of different networks apart", () => {
      const mainnetTransfer = tokenTransferFixture({ id: 1, transactionId: 101 });
      const shadownetTransfer = tokenTransferFixture({ id: 2, transactionId: 101 });

      store.dispatch(
        updateTokenTransfers({ network: MAINNET.name, transfers: [mainnetTransfer] })
      );
      store.dispatch(
        updateTokenTransfers({ network: SHADOWNET.name, transfers: [shadownetTransfer] })
      );

      expect(store.getState().assets.transfers.tokens).toEqual({
        mainnet: { 101: [mainnetTransfer] },
        shadownet: { 101: [shadownetTransfer] },
      });
    });
  });

  test("removeAccountsData", () => {
    store.dispatch(
      updateAccountStates([
        rawAccountFixture({
          address: "foo",
          balance: 500,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: null,
        }),
        rawAccountFixture({
          address: "bar",
          balance: 22,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: null,
        }),
        rawAccountFixture({
          address: "baz",
          balance: 33,
          stakedBalance: 123,
          unstakedBalance: 321,
          delegate: null,
        }),
      ])
    );

    store.dispatch(removeAccountsData(["bar", "baz", "qwerty"]));

    expect(store.getState().assets.accountStates).toEqual({
      foo: {
        balance: 56,
        delegate: null,
        stakedBalance: 123,
      },
    });
  });
});
