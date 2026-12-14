import { useAccountBalance, useAccountDelegate, useGetAccountStakedBalance, useIsAssetsInitialized } from "@amami/state";
import { type RawPkh, prettyTezAmount } from "@amami/tezos";

import { memo } from "react";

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

  // Unrevealed or empty accounts have no balance entry: show 0 once the assets
  // are loaded instead of nothing.
  const displayBalance = balance ?? (isInitialized ? 0 : undefined);
  const stakedTez = stakedBalance > 0 ? prettyTezAmount(stakedBalance) : null;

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
