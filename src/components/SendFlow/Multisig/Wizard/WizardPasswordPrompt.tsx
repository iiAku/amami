import { Dialog } from "@amami/components";

import { EnterPassword } from "../../../Onboarding/masterPassword/password/EnterPassword";

export const WizardPasswordPrompt = ({
  isLoading,
  onSubmit,
}: {
  isLoading: boolean;
  onSubmit: (password: string) => void;
}) => (
  <Dialog.Positioner>
    <Dialog.Content size="md">
      <Dialog.CloseTrigger aria-label="Close" />
      <EnterPassword isLoading={isLoading} onSubmit={onSubmit} />
    </Dialog.Content>
  </Dialog.Positioner>
);
