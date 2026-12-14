import {
  useAccountBalance,
  useAccountDelegate,
  useGetAccountStakedBalance,
  useIsAssetsInitialized,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh, prettyTezAmount } from "@amami/tezos";

import { memo, useEffect, useMemo } from "react";

import {
  readCachedAccountAmounts,
  writeCachedAccountAmounts,
} from "../../utils/cached-account-amounts";

/**
 * Right-hand side of an account tile: spendable balance, staked balance and
 * delegation status.
 *
 * Kept as a separate, memoized component so account-state updates only
 * re-render this column instead of the whole tile and its NFTs.
 */
export const AccountTileBalances = memo(function AccountTileBalances({ pkh }: { pkh: RawPkh }) {
  const balance = useAccountBalance(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);
  const currentDelegate = useAccountDelegate(pkh);
  const isInitialized = useIsAssetsInitialized();
  const network = useSelectedNetwork();

  const cached = useMemo(
    () => readCachedAccountAmounts(network.name, pkh),
    [network.name, pkh]
  );

  // While the assets load, show the last known amounts; once loaded, an
  // unrevealed or empty account shows 0 instead of nothing.
  const displayBalance =
    balance ?? (isInitialized ? 0 : cached.balance !== undefined ? Number(cached.balance) : undefined);
  const stakedAmount =
    stakedBalance > 0
      ? stakedBalance
      : !isInitialized && cached.staked
        ? Number(cached.staked)
        : 0;
  const stakedTez = stakedAmount > 0 ? prettyTezAmount(stakedAmount) : null;

  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    writeCachedAccountAmounts(network.name, pkh, {
      ...(balance !== undefined ? { balance: balance.toString() } : {}),
      staked: stakedBalance.toString(),
    });
  }, [balance, isInitialized, network.name, pkh, stakedBalance]);

  return (
    <div className="flex flex-col">
      {displayBalance !== undefined && (
        <h2 className="self-end font-mono text-base font-medium" data-testid="balance">
          {prettyTezAmount(displayBalance)}
        </h2>
      )}
      <p
        className="text-end text-sm font-normal text-gray-450"
        data-testid={stakedTez ? "staked-balance" : "is-delegated"}
      >
        {stakedTez
          ? (
            <>
              <span className="font-sans">Staked: </span>
              <span className="font-mono">{stakedTez}</span>
            </>
          )
          : currentDelegate
            ? "Delegated"
            : <>&nbsp;</>}
      </p>
    </div>
  );
});
