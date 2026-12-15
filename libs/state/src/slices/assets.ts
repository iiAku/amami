import { type Delegate, type TokenBalance, fromRawTokenBalance } from "@amami/core";
import { type NetworkName, type RawPkh } from "@amami/tezos";
import {
  type RawTzktAccount,
  type RawTzktTokenBalance,
  type RawTzktTokenTransfer,
  type RawTzktUnstakeRequest,
  type TzktAlias,
} from "@amami/tzkt";
import { createSlice } from "@reduxjs/toolkit";
import { compact, groupBy, isEqual, omit, sortBy } from "@amami/utils";

import { accountsActions } from "./accounts/accounts";

type TransactionId = number;

type TokenTransfersByNetwork = Record<
  NetworkName,
  Record<TransactionId, RawTzktTokenTransfer[]> | undefined
>;

type UnstakeRequest = Omit<RawTzktUnstakeRequest, "staker">;

type AccountState = {
  delegate: TzktAlias | null;
  balance: number;
  stakedBalance: number;
  tokens?: TokenBalance[];
  unstakeRequests?: UnstakeRequest[];
};

type State = {
  block: {
    level?: number;
    cycle?: number;
  };
  accountStates: Record<RawPkh, AccountState | undefined>;
  transfers: {
    tokens: TokenTransfersByNetwork;
  };
  bakers: Delegate[];
  conversionRate: number | undefined; // XTZ/USD conversion rate
  refetchTrigger: number;
  isLoading: boolean;
  isInitialized: boolean;
  lastTimeUpdated: string | null;
};

export const assetsInitialState: State = {
  block: {},
  transfers: { tokens: {} },
  accountStates: {},
  bakers: [],
  conversionRate: undefined,
  refetchTrigger: 0,
  isLoading: false,
  isInitialized: false,
  lastTimeUpdated: null,
};

export const assetsSlice = createSlice({
  name: "assets",
  initialState: assetsInitialState,
  extraReducers: builder => builder.addCase(accountsActions.reset, () => assetsInitialState),
  reducers: {
    reset: () => assetsInitialState,
    updateBlock: (state, { payload }: { payload: { level: number; cycle: number } }) => {
      if (state.block.level !== payload.level || state.block.cycle !== payload.cycle) {
        state.block = payload;
      }
    },
    updateTokenTransfers: (
      state,
      { payload: { network, transfers } }: {
        payload: { network: NetworkName; transfers: RawTzktTokenTransfer[] };
      }
    ) => {
      transfers.forEach(transfer => {
        // Transfers without a transaction are rendered on their own
        if (typeof transfer.transactionId !== "number") {
          return;
        }

        const { transactionId } = transfer;
        const networkTransfers = (state.transfers.tokens[network] ??= {});
        const current = networkTransfers[transactionId] ?? [];

        if (current.some(({ id }) => id === transfer.id)) {
          return;
        }

        networkTransfers[transactionId] = [...current, transfer].sort((a, b) => a.id - b.id);
      });
    },
    updateAccountStates: (state, { payload }: { payload: RawTzktAccount[] }) => {
      payload.forEach(accountInfo => {
        const {
          balance: totalBalance,
          address,
          delegate,
          stakedBalance,
          unstakedBalance,
          rollupBonds,
          smartRollupBonds,
        } = accountInfo;

        const balance =
          totalBalance - stakedBalance - unstakedBalance - rollupBonds - smartRollupBonds;

        const current = state.accountStates[address];

        if (
          !current ||
          current.balance !== balance ||
          current.stakedBalance !== stakedBalance ||
          !isEqual(current.delegate, delegate)
        ) {
          state.accountStates[address] = {
            ...current,
            ...{ delegate, balance, stakedBalance },
          } as AccountState;
        }
      });
    },
    updateUnstakeRequests: (state, { payload }: { payload: RawTzktUnstakeRequest[] }) => {
      const groupedByPkh = groupBy(payload, req => req.staker.address);
      const nextByPkh = new Map(
        Object.entries(groupedByPkh).map(([pkh, requests]) => [
          pkh,
          sortBy(
            requests.map(req => omit(req, "staker")),
            "cycle"
          ),
        ])
      );

      for (const [pkh, accountState] of Object.entries(state.accountStates)) {
        if (!accountState) {
          continue;
        }

        const next = nextByPkh.get(pkh) ?? [];
        if (!isEqual(accountState.unstakeRequests ?? [], next)) {
          state.accountStates[pkh] = { ...accountState, unstakeRequests: next };
        }
      }

      for (const [pkh, next] of nextByPkh) {
        if (!state.accountStates[pkh]) {
          state.accountStates[pkh] = { unstakeRequests: next } as unknown as AccountState;
        }
      }
    },
    // when we change networks current account states become obsolete
    cleanAccountStates: state => {
      state.accountStates = {};
    },
    updateTokenBalance: (state, { payload }: { payload: RawTzktTokenBalance[] }) => {
      const groupedByPkh = groupBy(payload, tokenBalance => tokenBalance.account.address);
      const nextByPkh = new Map(
        Object.entries(groupedByPkh).map(([pkh, rawTokenBalances]) => {
          const accountTokenBalances = compact(rawTokenBalances.map(fromRawTokenBalance)).map(
            ({ balance, contract, tokenId, lastLevel }) => ({
              balance,
              contract,
              tokenId,
              lastLevel,
            })
          );

          return [pkh, accountTokenBalances];
        })
      );

      for (const [pkh, accountState] of Object.entries(state.accountStates)) {
        if (!accountState) {
          continue;
        }

        const next = nextByPkh.get(pkh) ?? [];
        if (!isEqual(accountState.tokens ?? [], next)) {
          state.accountStates[pkh] = { ...accountState, tokens: next };
        }
      }

      for (const [pkh, next] of nextByPkh) {
        if (!state.accountStates[pkh]) {
          state.accountStates[pkh] = { tokens: next } as unknown as AccountState;
        }
      }
    },
    removeAccountsData: (state, { payload: pkhs }: { payload: RawPkh[] }) => {
      pkhs.forEach(pkh => {
        delete state.accountStates[pkh];
      });
    },
    updateBakers: (state, { payload }: { payload: Delegate[] }) => {
      if (!isEqual(state.bakers, payload)) {
        state.bakers = payload;
      }
    },
    updateConversionRate: (
      state,
      { payload: rate }: { type: string; payload: number | undefined }
    ) => {
      if (state.conversionRate !== rate) {
        state.conversionRate = rate;
      }
    },
    refetch: state => {
      state.refetchTrigger += 1;
    },
    setIsLoading: (state, { payload: isLoading }: { payload: boolean }) => {
      if (state.isLoading !== isLoading) {
        state.isLoading = isLoading;
      }
    },
    setIsInitialized: (state, { payload: isInitialized }: { payload: boolean }) => {
      if (state.isInitialized !== isInitialized) {
        state.isInitialized = isInitialized;
      }
    },
    setLastTimeUpdated: (state, { payload: lastTimeUpdated }: { payload: string }) => {
      if (state.lastTimeUpdated !== lastTimeUpdated) {
        state.lastTimeUpdated = lastTimeUpdated;
      }
    },
  },
});

export const assetsActions = assetsSlice.actions;
