import { Button } from "@amami/components";

import { KeyIcon, LinkIcon, WalletPlusIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const ConnectOrCreate = ({
  goToStep,
}: {
  goToStep: (step: OnboardingStep) => void;
}) => (
  <ModalContentWrapper
    icon={<WalletPlusIcon />}
    subtitle="Create a new wallet, import an existing one, or generate a tz4 address."
    title="Add Account"
  >
    <div className="flex flex-col gap-4 inline-full">
      <Button
        className="cursor-pointer inline-full"
        leftIcon={<WalletPlusIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ => goToStep({ type: "notice" })}
        size="lg"
        variant="primary"
      >
        Create a new Account
      </Button>
      <Button
        className="cursor-pointer inline-full"
        leftIcon={<LinkIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ => goToStep({ type: "connectOptions" })}
        size="lg"
        variant="tertiary"
      >
        I already have a wallet
      </Button>
      <Button
        className="cursor-pointer inline-full"
        leftIcon={<KeyIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ => goToStep({ type: "nameAccount", account: { type: "generated_tz4" } })}
        size="lg"
        variant="tertiary"
      >
        Generate tz4 address
      </Button>
    </div>
  </ModalContentWrapper>
);
