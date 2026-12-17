import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useGetAccountStakedBalance, useGetProtocolSettings } from "@amami/state";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";
import { FlowModalShell } from "../FlowModalShell";
import { NoticeSteps } from "../NoticeSteps";

// TODO: test
export const NoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const stakedBalance = useGetAccountStakedBalance(account.address.pkh);
  const { unstakeFinalizationDelay } = useGetProtocolSettings();

  return (
    <FlowModalShell
      footer={
        <Dialog.Footer>
          <Button
            className="inline-full"
            onClick={() => openWith(<FormPage sender={account} stakedBalance={stakedBalance} />)}
            size="lg"
          >
            I understand
          </Button>
        </Dialog.Footer>
      }
      icon={<WarningIcon className="block-6 inline-6" />}
      subTitle={`After submitting an unstake, the chosen amount will become finalizable after ${unstakeFinalizationDelay} cycles. Then you will need to finalize unstaked balances in order to make them spendable.`}
      title="Important Notice"
    >
      <NoticeSteps className="mbs-5" steps={["unstake", "finalize"]} />
    </FlowModalShell>
  );
};
