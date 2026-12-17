import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useGetProtocolSettings } from "@amami/state";
import { type TzktAlias } from "@amami/tzkt";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";
import { FlowModalShell } from "../FlowModalShell";

export const ChangeDelegateNoticeModal = ({
  account,
  delegate,
}: {
  account: Account;
  delegate: TzktAlias;
}) => {
  const { openWith } = useDynamicModalActions();
  const { unstakeFinalizationDelay } = useGetProtocolSettings();

  return (
    <FlowModalShell
      footer={
        <Dialog.Footer>
          <Button
            className="inline-full"
            onClick={() =>
              openWith(
                <FormPage
                  form={{
                    baker: delegate.address,
                    sender: account.address.pkh,
                  }}
                  sender={account}
                />
              )
            }
            size="lg"
          >
            I understand
          </Button>
        </Dialog.Footer>
      }
      icon={<WarningIcon className="block-6 inline-6" />}
      subTitle={`Changing the baker will automatically unstake all the existing staked balance. This balance will be finalizable after ${unstakeFinalizationDelay} cycles.`}
      title="Important Notice"
    />
  );
};
