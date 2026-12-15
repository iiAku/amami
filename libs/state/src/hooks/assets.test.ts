import {
  mockBaker,
  mockMnemonicAccount,
  rawAccountFixture,
  tokenTransferFixture,
} from "@amami/core";
import { MAINNET, SHADOWNET, mockImplicitAddress } from "@amami/tezos";
import { BigNumber } from "bignumber.js";

import {
  useBakerList,
  useGetAccountDelegate,
  useIsBlockFinalised,
  useSpendableBalanceOfAllAccounts,
  useStakedBalanceOfAllAccounts,
  useTokenTransfers,
} from "./assets";
import { accountsActions, assetsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccount, renderHook } from "../testUtils";

let store: AmamiStore;
beforeEach(() => {
  store = makeStore();
});

describe("useTokenTransfers", () => {
  it("returns an empty array when there are no transfers", () => {
    const { result } = renderHook(() => useTokenTransfers(101), { store });

    expect(result.current).toEqual([]);
  });

  it("returns all transfers of the transaction for the selected network", () => {
    const first = tokenTransferFixture({ id: 1, transactionId: 101 });
    const second = tokenTransferFixture({ id: 2, transactionId: 101 });
    store.dispatch(
      assetsActions.updateTokenTransfers({ network: MAINNET.name, transfers: [second, first] })
    );

    const { result } = renderHook(() => useTokenTransfers(101), { store });

    expect(result.current.map(transfer => transfer.id)).toEqual([1, 2]);
    expect(result.current.map(transfer => transfer.type)).toEqual([
      "token_transfer",
      "token_transfer",
    ]);
  });

  it("only returns transfers of the selected network", () => {
    const mainnetTransfer = tokenTransferFixture({ id: 1, transactionId: 101 });
    const shadownetTransfer = tokenTransferFixture({ id: 2, transactionId: 101 });
    store.dispatch(
      assetsActions.updateTokenTransfers({ network: MAINNET.name, transfers: [mainnetTransfer] })
    );
    store.dispatch(
      assetsActions.updateTokenTransfers({ network: SHADOWNET.name, transfers: [shadownetTransfer] })
    );
    store.dispatch(networksActions.setCurrent(SHADOWNET));

    const { result } = renderHook(() => useTokenTransfers(101), { store });

    expect(result.current.map(transfer => transfer.id)).toEqual([2]);
  });
});

describe("useBakerList", () => {
  it("should return bakers in store", () => {
    store.dispatch(assetsActions.updateBakers([mockBaker(1), mockBaker(2)]));

    const { result } = renderHook(useBakerList, { store });

    expect(result.current).toEqual([mockBaker(1), mockBaker(2)]);
  });
});

describe("useSpendableBalanceOfAllAccounts", () => {
  it("returns null if there are no balances", () => {
    const { result } = renderHook(() => useSpendableBalanceOfAllAccounts(), { store });

    expect(result.current).toBeNull();
  });

  it("returns total balance in both mutez and USD", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    store.dispatch(assetsActions.updateConversionRate(0.5));
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({ address: mockImplicitAddress(0).pkh, balance: 1000000 }),
      ])
    );

    const { result } = renderHook(() => useSpendableBalanceOfAllAccounts(), { store });

    expect(result.current).toEqual({ mutez: "1000000", usd: BigNumber("0.5") });
  });

  it("excludes hidden accounts from the total balance", () => {
    const visible = mockMnemonicAccount(0);
    const hidden = mockMnemonicAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({ address: visible.address.pkh, balance: 1000000 }),
        rawAccountFixture({ address: hidden.address.pkh, balance: 2000000 }),
      ])
    );

    const { result } = renderHook(() => useSpendableBalanceOfAllAccounts(), { store });

    expect(result.current).toEqual({ mutez: "1000000", usd: undefined });
  });
});

describe("useStakedBalanceOfAllAccounts", () => {
  it("returns null if there are no staked balances", () => {
    const { result } = renderHook(() => useStakedBalanceOfAllAccounts(), { store });

    expect(result.current).toBeNull();
  });

  it("returns the total staked balance of the visible accounts", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    store.dispatch(assetsActions.updateConversionRate(0.5));
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({ address: mockImplicitAddress(0).pkh, stakedBalance: 3000000 }),
      ])
    );

    const { result } = renderHook(() => useStakedBalanceOfAllAccounts(), { store });

    expect(result.current).toEqual({ mutez: "3000000", usd: BigNumber("1.5") });
  });
});

describe("useIsBlockFinalised", () => {
  it.each([0, 1])("returns false %d block(s) away", diff => {
    store.dispatch(assetsActions.updateBlock({ level: 10, cycle: 1 }));

    const {
      result: { current: isFinalized },
    } = renderHook(() => useIsBlockFinalised(10 - diff), { store });

    expect(isFinalized).toEqual(false);
  });

  it("returns true 2 blocks away", () => {
    store.dispatch(assetsActions.updateBlock({ level: 10, cycle: 1 }));

    const {
      result: { current: isFinalized },
    } = renderHook(() => useIsBlockFinalised(8), { store });

    expect(isFinalized).toEqual(true);
  });

  it("returns null if current level is not available", () => {
    const {
      result: { current: isFinalized },
    } = renderHook(() => useIsBlockFinalised(8), { store });

    expect(isFinalized).toBeNull();
  });
});

describe("useGetAccountDelegate", () => {
  it("returns undefined if the delegate is not set", () => {
    const {
      result: { current: getDelegate },
    } = renderHook(() => useGetAccountDelegate(), { store });

    expect(getDelegate(mockImplicitAddress(0).pkh)).toBeUndefined();
  });

  it("returns account's delegate", () => {
    const address = mockImplicitAddress(0).pkh;
    const delegateAddress = mockImplicitAddress(1).pkh;
    store.dispatch(
      assetsActions.updateAccountStates([{ address, delegate: delegateAddress } as any])
    );
    const {
      result: { current: getDelegate },
    } = renderHook(() => useGetAccountDelegate(), { store });

    expect(getDelegate(address)).toEqual(delegateAddress);
  });
});
