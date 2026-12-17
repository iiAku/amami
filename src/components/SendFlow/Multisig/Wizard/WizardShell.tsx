import { Dialog, Stepper } from "@amami/components";
import { type Network } from "@amami/tezos";

import { type ReactNode } from "react";

import { KeyIcon } from "../../../../assets/icons";
import { FlowPageHeading } from "../../FormPageHeader";
import { ModalBackButton } from "../../../ModalBackButton";

export const WizardShell = ({
  title,
  subtitle,
  network,
  roleLabel,
  steps,
  currentStep,
  children,
  footer,
  onBack,
  testId,
}: {
  title: string;
  subtitle?: string;
  network?: Network;
  roleLabel?: "Coordinator" | "Participant";
  steps: string[];
  currentStep: number;
  children: ReactNode;
  footer?: ReactNode;
  onBack?: () => void;
  testId: string;
}) => (
  <Dialog.Positioner>
    <Dialog.Content
      className="flex flex-col max-block-[calc(100vh-2rem)]"
      data-testid={testId}
    >
      <form
        className="flex flex-1 flex-col inline-full min-block-0"
        onSubmit={event => event.preventDefault()}
      >
        <div
          className="shrink-0 pbe-4 inline-full"
          data-testid="wizard-top-section"
        >
          <FlowPageHeading
            icon={<KeyIcon className="block-6 inline-6" />}
            network={network}
            subTitle={subtitle}
            title={title}
            titleTestId="native-multisig-wizard-title"
          />
          <div className="mbs-4 flex items-center justify-between gap-2">
            {roleLabel && (
              <span
                className="
                  rounded-md border border-green/40 bg-green/10 px-2 py-1
                  text-xs font-semibold text-green-light
                "
                data-testid="wizard-role-badge"
              >
                {roleLabel}
              </span>
            )}
            <span className="text-xs text-gray-450">Everything stays in this app</span>
          </div>
          <Stepper className="mbs-4" currentStep={currentStep} steps={steps} />
        </div>
        <Dialog.Body
          className="flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0"
          data-testid="wizard-scroll-body"
        >
          {children}
        </Dialog.Body>
        {footer && <Dialog.Footer className="shrink-0">{footer}</Dialog.Footer>}
        <Dialog.CloseTrigger aria-label="Close" />
        {onBack && <ModalBackButton onClick={onBack} />}
      </form>
    </Dialog.Content>
  </Dialog.Positioner>
);
