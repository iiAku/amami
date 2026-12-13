import {
  type Delegate,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
  type TokenBalanceWithToken,
} from "@amami/core";
import { type RawPkh, mutezToTez } from "@amami/tezos";
import { type RawTzktUnstakeRequest, type TokenTransferOperation } from "@amami/tzkt";
import { BigNumber } from "bignumber.js";
import { compact, fromPairs } from "@amami/utils";
import { useMemo } from "react";
import { shallowEqual } from "react-redux";

import { useGetToken } from "./tokens";
import { useAppSelector } from "./useAppSelector";
import { useVisibleAccountPkhs } from "./visibleAccounts";

const useGetAccountStates = () => useAppSelector(s => s.assets.accountStates);

const EMPTY_UNSTAKE_REQUESTS: Omit<RawTzktUnstakeRequest, "staker">[] = [];

export const useAccountState = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]);

export const useAccountBalance = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]?.balance);

export const useAccountStakedBalance = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]?.stakedBalance ?? 0);

export const useAccountUnstakeRequests = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]?.unstakeRequests ?? EMPTY_UNSTAKE_REQUESTS);

export const useHasUnstakeRequests = (pkh: string) =>
  useAppSelector(s => (s.assets.accountStates[pkh]?.unstakeRequests?.length ?? 0) > 0);

export const useAccountDelegate = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]?.delegate);

export const useGetAccountState = () => {
  const accountStates = useGetAccountStates();
  return (pkh: string) => accountStates[pkh];
};

export const useGetAccountDelegate = () => {
  const getAccountState = useGetAccountState();
  return (pkh: string) => getAccountState(pkh)?.delegate;
};

// returns spendable balance
export const useGetAccountBalance = () => {
  const getAccountState = useGetAccountState();

  return (pkh: string) => {
    const state = getAccountState(pkh);
    if (!state) {
      return undefined;
    }
    return state.balance;
  };
};

// Tenderbake guarantees block finality after 2 confirmations
export const useIsBlockFinalised = (level: number) =>
  useAppSelector(s =>
    s.assets.block.level ? s.assets.block.level - level >= 2 : null
  );

// returns the current cycle, used to only show completed rewards
export const useCurrentCycle = () => useAppSelector(s => s.assets.block.cycle);


export const useAllNfts = (): Record<RawPkh, NFTBalance[] | undefined> => {
  const getAccountNFTs = useGetAccountNFTs();
  const accountStates = useGetAccountStates();

  return fromPairs(Object.keys(accountStates).map(address => [address, getAccountNFTs(address)]));
};

const useGetAccountAssets = () => {
  const getToken = useGetToken();
  const getAccountState = useGetAccountState();

  return (pkh: string): TokenBalanceWithToken[] => {
    const tokenBalances = getAccountState(pkh)?.tokens || [];

    return compact(
      tokenBalances.map(({ contract, tokenId, ...rest }) => {
        const token = getToken(contract, tokenId);
        return token && { ...token, ...rest };
      })
    );
  };
};

const useGetAccountFA2Tokens = () => {
  const getAssets = useGetAccountAssets();

  return (pkh: string) =>
    getAssets(pkh).filter((asset): asset is FA2TokenBalance => asset.type === "fa2");
};

const useGetAccountFA1Tokens = () => {
  const getAssets = useGetAccountAssets();

  return (pkh: string) =>
    getAssets(pkh).filter((asset): asset is FA12TokenBalance => asset.type === "fa1.2");
};

export const useGetAccountAllTokens = () => {
  const getFA1 = useGetAccountFA1Tokens();
  const getFA2 = useGetAccountFA2Tokens();

  return (pkh: string) => [...getFA1(pkh), ...getFA2(pkh)];
};

export const useGetAccountNFTs = () => {
  const getAssets = useGetAccountAssets();

  return (pkh: string) =>
    getAssets(pkh).filter((asset): asset is NFTBalance => asset.type === "nft");
};

export const useAccountRawTokens = (pkh: string) =>
  useAppSelector(s => s.assets.accountStates[pkh]?.tokens);

export const useHasTokens = (pkhs: string[]) =>
  useAppSelector(state =>
    pkhs.some(pkh => (state.assets.accountStates[pkh]?.tokens?.length ?? 0) > 0)
  );

const useAccountAssets = (pkh: string): TokenBalanceWithToken[] => {
  const getToken = useGetToken();
  const tokenBalances = useAccountRawTokens(pkh);

  return useMemo(
    () =>
      compact(
        (tokenBalances || []).map(({ contract, tokenId, ...rest }) => {
          const token = getToken(contract, tokenId);
          return token && { ...token, ...rest };
        })
      ),
    [getToken, tokenBalances]
  );
};

export const useAccountTokens = (pkh: string): (FA12TokenBalance | FA2TokenBalance)[] => {
  const assets = useAccountAssets(pkh);

  return useMemo(
    () => [
      ...assets.filter((asset): asset is FA12TokenBalance => asset.type === "fa1.2"),
      ...assets.filter((asset): asset is FA2TokenBalance => asset.type === "fa2"),
    ],
    [assets]
  );
};

export const useAccountNfts = (pkh: string): NFTBalance[] => {
  const assets = useAccountAssets(pkh);

  return useMemo(() => assets.filter((asset): asset is NFTBalance => asset.type === "nft"), [
    assets,
  ]);
};

export const useNftsByOwners = (pkhs: string[]): Record<RawPkh, NFTBalance[] | undefined> => {
  const getToken = useGetToken();
  const tokensByPkh = useAppSelector(
    state => pkhs.map(pkh => state.assets.accountStates[pkh]?.tokens),
    shallowEqual
  );

  return useMemo(
    () =>
      fromPairs(
        pkhs.map((pkh, index) => [
          pkh,
          compact(
            (tokensByPkh[index] || []).map(({ contract, tokenId, ...rest }) => {
              const token = getToken(contract, tokenId);
              return token?.type === "nft" ? { ...token, ...rest } : null;
            })
          ),
        ])
      ),
    [getToken, pkhs, tokensByPkh]
  );
};

export const useTokenTransfer = (transactionId: number) => {
  const transfer = useAppSelector(s => s.assets.transfers.tokens[transactionId]);

  return useMemo(
    () => (transfer ? { ...transfer, type: "token_transfer" as const } : undefined),
    [transfer]
  );
};

export const useGetTokenTransfer = () => {
  const tokenTransfers = useAppSelector(s => s.assets.transfers.tokens);
  return (transactionId: number): TokenTransferOperation | undefined => {
    const transfer = tokenTransfers[transactionId];
    return transfer && { ...transfer, type: "token_transfer" };
  };
};

const useConversionRate = () => useAppSelector(s => s.assets.conversionRate);

export const useTezToDollar = () => {
  const rate = useConversionRate();

  if (!rate) {
    return () => undefined;
  }

  // tezosBalance is in tez
  return (tezosBalanceTez: string): BigNumber =>
    BigNumber(tezosBalanceTez).multipliedBy(rate).decimalPlaces(2, BigNumber.ROUND_UP);
};

export const useMutezToUsd = () => {
  const tezToDollar = useTezToDollar();

  return (tezosBalanceMutez: string) => tezToDollar(mutezToTez(tezosBalanceMutez).toFixed());
};

export const useGetDollarBalance = () => {
  const tezToDollar = useTezToDollar();

  const getAccountBalance = useGetAccountBalance();

  return (pkh: string) => {
    const mutezBalance = getAccountBalance(pkh);

    return mutezBalance === undefined ? undefined : tezToDollar(mutezToTez(mutezBalance).toFixed());
  };
};

/**
 * @returns Total spendable balance across all accounts in both mutez and USD
 *          or null if there are no balances (not fetched yet, for example)
 */
export const useSpendableBalanceOfAllAccounts = () => {
  const visiblePkhs = useVisibleAccountPkhs();

  const mutez = useAppSelector(state => {
    let hasBalance = false;
    let total = BigNumber(0);

    for (const pkh of visiblePkhs) {
      const balance = state.assets.accountStates[pkh]?.balance;

      if (balance !== undefined) {
        hasBalance = true;
        total = total.plus(balance);
      }
    }

    return hasBalance ? total.toFixed() : null;
  });
  const rate = useAppSelector(state => state.assets.conversionRate);

  return useMemo(() => {
    if (mutez === null) {
      return null;
    }

    const usdBalance = rate
      ? BigNumber(mutezToTez(mutez).toFixed())
        .multipliedBy(rate)
        .decimalPlaces(2, BigNumber.ROUND_UP)
      : undefined;

    return { mutez, usd: usdBalance };
  }, [mutez, rate]);
};

export const useBakerList = (): Delegate[] => useAppSelector(state => state.assets.bakers);

/**
 * @returns Total staked balance across all visible accounts in both mutez and
 *          USD, or null if there are no staked balances (not fetched yet, for example)
 */
export const useStakedBalanceOfAllAccounts = () => {
  const visiblePkhs = useVisibleAccountPkhs();

  const mutez = useAppSelector(state => {
    let hasBalance = false;
    let total = BigNumber(0);

    for (const pkh of visiblePkhs) {
      const stakedBalance = state.assets.accountStates[pkh]?.stakedBalance;

      if (stakedBalance !== undefined) {
        hasBalance = true;
        total = total.plus(stakedBalance);
      }
    }

    return hasBalance ? total.toFixed() : null;
  });
  const rate = useAppSelector(state => state.assets.conversionRate);

  return useMemo(() => {
    if (mutez === null) {
      return null;
    }

    const usdBalance = rate
      ? BigNumber(mutezToTez(mutez).toFixed())
        .multipliedBy(rate)
        .decimalPlaces(2, BigNumber.ROUND_UP)
      : undefined;

    return { mutez, usd: usdBalance };
  }, [mutez, rate]);
};

export const useGetBaker = () => {
  const bakers = useBakerList();
  return (rawPkh: string) => bakers.find(baker => baker.address === rawPkh);
};

export const useIsLoading = () => useAppSelector(state => state.assets.isLoading);

export const useIsAssetsInitialized = () =>
  useAppSelector(state => state.assets.isInitialized);

export const useLastTimeUpdated = () => useAppSelector(state => state.assets.lastTimeUpdated);
