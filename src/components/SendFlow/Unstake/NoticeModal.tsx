import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useGetAccountStakedBalance } from "@amami/state";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";
import { NoticeModalShell } from "../NoticeModalShell";
import { NoticeSteps } from "../NoticeSteps";

// TODO: test
export const NoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const stakedBalance = useGetAccountStakedBalance(account.address.pkh);

  return (
    <NoticeModalShell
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
      subTitle="After submitting an unstake, the chosen amount will become finalizable after 4 cycles (~10 days). Then you will need to finalize unstaked balances in order to make them spendable."
      title="Important Notice"
    >
      <NoticeSteps className="mbs-5" steps={["unstake", "finalize"]} />
    </NoticeModalShell>
  );
};
