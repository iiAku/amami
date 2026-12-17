import { Button, Dialog, useDynamicModalActions } from "@amami/components";

import { KeyIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../../Onboarding/ModalContentWrapper";
import { NativeMultisigSetupWizardModal } from "../Multisig/Wizard/NativeMultisigSetupWizardModal";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { MULTISIG_COMPARISON_URL } from "../../../views/guides/constants";
import { NameMultisigFormPage } from "./NameMultisigFormPage";

export const ChooseMultisigType = () => {
  const { openWith } = useDynamicModalActions();

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.CloseTrigger aria-label="Close" />
        <ModalContentWrapper
          icon={<KeyIcon />}
          subtitle="Choose how the multisig account will be managed."
          title="Create New Multisig"
        >
          <div className="flex flex-col gap-4 inline-full">
            <Button
              className="inline-full"
              data-testid="contract-multisig-option"
              onClick={() => openWith(<NameMultisigFormPage />)}
              size="lg"
            >
              Contract Multisig
            </Button>
            <Button
              className="inline-full"
              data-testid="native-multisig-option"
              onClick={() => openWith(<NativeMultisigSetupWizardModal />, { size: "md" })}
              size="lg"
              variant="tertiary"
            >
              Native tz4 Multisig (BLS)
            </Button>
            <Tz4LearnMoreLink
              className="justify-center"
              href={MULTISIG_COMPARISON_URL}
              label="Compare contract and native multisig"
            />
          </div>
        </ModalContentWrapper>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
