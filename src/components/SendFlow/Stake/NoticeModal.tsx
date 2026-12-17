import { Button, Checkbox, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";
import { useGetProtocolSettings } from "@amami/state";

import { useForm, useWatch } from "react-hook-form";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";
import { FlowModalShell } from "../FlowModalShell";

export const NoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const { unstakeFinalizationDelay } = useGetProtocolSettings();
  const { control, setValue } = useForm<{ consent: boolean }>({
    mode: "onTouched",
    defaultValues: { consent: false },
  });

  const consent = useWatch({ control, name: "consent" });

  return (
    <FlowModalShell
      footer={
        <Dialog.Footer>
          <Button
            className="inline-full"
            disabled={!consent}
            onClick={() => openWith(<FormPage sender={account} />)}
            size="lg"
          >
            Continue
          </Button>
        </Dialog.Footer>
      }
      icon={<WarningIcon className="block-6 inline-6" />}
      subTitle="Staking locks your funds and carries risk. Review the details before continuing."
      title="Disclaimer"
    >
      <div className="mbs-5 flex flex-col gap-3 text-sm/normal text-gray-400">
        <p>
          Staked balances are locked in your account until they are manually unstaked and
          finalized. You need to wait {unstakeFinalizationDelay} cycles to finalize after an
          unstake.
        </p>
        <p>
          Staked funds are at risk. You might lose a portion of your stake if the chosen baker is
          slashed for not following Tezos consensus mechanism rules.
        </p>
      </div>

      <Checkbox.Root
        className="mbs-4 rounded-md bg-gray-800/60 px-4 py-3"
        onCheckedChange={event => setValue("consent", event.checked === true)}
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>I understand and accept the risks.</Checkbox.Label>
      </Checkbox.Root>
    </FlowModalShell>
  );
};
