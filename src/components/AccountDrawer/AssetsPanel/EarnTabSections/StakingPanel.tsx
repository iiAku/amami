import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, type ImplicitAccount } from "@amami/core";
import { useAccountDelegate, useGetAccountStakedBalance } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { BakerRow } from "./BakerRow";
import { PendingUnstakeRequests } from "../PendingUnstakeRequests/PendingUnstakeRequests";
import { DetailRow } from "../../../DetailRow";
import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../../../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { NoticeModal as StakeNoticeModal } from "../../../SendFlow/Stake/NoticeModal";
import { NoticeModal as UnstakeNoticeModal } from "../../../SendFlow/Unstake/NoticeModal";

/**
 * Staking panel of the Earn tab: staked balance, current baker, the
 * stake/unstake actions and the pending unstake requests.
 */
export const StakingPanel = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const pkh = account.address.pkh;
  const delegate = useAccountDelegate(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);

  return (
    <div>
      <DetailRow
        data-testid="staked-balance"
        label="Staked:"
        value={<span className="font-mono">{prettyTezAmount(stakedBalance)}</span>}
      />
      <BakerRow baker={delegate} className="border-transparent" />
      <div className="mbs-4 flex gap-2">
        <Button
          className="flex-1"
          disabled={!stakedBalance || nativeNeedsProof}
          onClick={() =>
            void runNativeMultisigAction(account, () =>
              openWith(<UnstakeNoticeModal account={account} />)
            )
          }
          title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
          variant="secondary"
        >
          Unstake
        </Button>
        <Button
          className="flex-1"
          disabled={!delegate || nativeNeedsProof}
          onClick={() =>
            void runNativeMultisigAction(account, () =>
              openWith(<StakeNoticeModal account={account} />)
            )
          }
          title={nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined}
        >
          Stake
        </Button>
      </div>
      {nativeNeedsProof && (
        <p
          className="mbs-2 text-xs text-orange-light"
          data-testid="native-multisig-staking-blocked-hint"
        >
          {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
        </p>
      )}
      <PendingUnstakeRequests className="mbs-6" account={account as ImplicitAccount} />
    </div>
  );
};
