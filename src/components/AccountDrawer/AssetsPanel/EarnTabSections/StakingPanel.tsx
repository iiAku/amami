import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, type ImplicitAccount } from "@amami/core";
import { useAccountDelegate, useGetAccountStakedBalance } from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { BakerRow } from "./BakerRow";
import { PendingUnstakeRequests } from "../PendingUnstakeRequests/PendingUnstakeRequests";
import { DetailRow } from "../../../DetailRow";
import { NoticeModal as StakeNoticeModal } from "../../../SendFlow/Stake/NoticeModal";
import { NoticeModal as UnstakeNoticeModal } from "../../../SendFlow/Unstake/NoticeModal";

/**
 * Staking panel of the Earn tab: staked balance, current baker, the
 * stake/unstake actions and the pending unstake requests.
 */
export const StakingPanel = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const pkh = account.address.pkh;
  const delegate = useAccountDelegate(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);
  // Contract accounts (KT1), including contract multisigs, cannot stake at the
  // protocol level. Native tz4 multisig accounts are implicit and will be able
  // to stake, so gate by address type instead of account type.
  const isContractAccount = account.address.type === "contract";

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
          disabled={!stakedBalance || isContractAccount}
          onClick={() => openWith(<UnstakeNoticeModal account={account} />)}
          variant="secondary"
        >
          Unstake
        </Button>
        <Button
          className="flex-1"
          disabled={!delegate || isContractAccount}
          onClick={() => openWith(<StakeNoticeModal account={account} />)}
        >
          Stake
        </Button>
      </div>
      {!isContractAccount && (
        <PendingUnstakeRequests className="mbs-6" account={account as ImplicitAccount} />
      )}
    </div>
  );
};
