import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";

import { FormPage } from "./FormPage";
import { BakerIcon } from "../../../assets/icons";
import { NoticeModalShell } from "../NoticeModalShell";
import { NoticeSteps } from "../NoticeSteps";

export const NewDelegateNoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();

  return (
    <NoticeModalShell
      footer={
        <Dialog.Footer>
          <Button
            className="inline-full"
            onClick={() => openWith(<FormPage sender={account} />)}
            size="lg"
          >
            Continue
          </Button>
        </Dialog.Footer>
      }
      icon={<BakerIcon className="block-6 inline-6" />}
      subTitle="Earn risk-free rewards by delegating to a Tezos baker. Delegated funds remain in your account, and you can always spend them at will."
      title="Delegation"
    >
      <NoticeSteps className="mbs-5" steps={["delegate", "stake tez"]} />
    </NoticeModalShell>
  );
};
