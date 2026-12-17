import { type RawPkh } from "@amami/tezos";
import { Dialog } from "@amami/components";

import { EnterPassword } from "../../../Onboarding/masterPassword/password/EnterPassword";
import { ParticipantRequestPasteStep } from "./ParticipantRequestPasteStep";
import { ParticipantRequestReviewStep } from "./ParticipantRequestReviewStep";
import { ParticipantRequestShareStep } from "./ParticipantRequestShareStep";
import { useParticipantRequestWizard } from "./useParticipantRequestWizard";
import { WizardShell } from "./WizardShell";

const STEPS = ["Request", "Review", "Signature"];

export const ParticipantRequestWizard = ({
  preferredPkh,
}: {
  preferredPkh?: RawPkh;
}) => {
  const wizard = useParticipantRequestWizard(preferredPkh);
  const { step, decodedRequest, isLoading, passwordOpen, submitPassword } = wizard;

  if (passwordOpen) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => void submitPassword(password)}
          />
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  return (
    <WizardShell
      currentStep={step}
      roleLabel="Participant"
      steps={STEPS}
      subtitle={
        step === 0
          ? "Paste the signing request JSON the coordinator sent you."
          : step === 1
            ? "Review the decoded operations before signing."
            : "Send your signature share back to the coordinator."
      }
      testId="native-multisig-request-wizard"
      title={
        step === 0
          ? "Paste signing request"
          : step === 1
            ? "Review & sign"
            : "Your signature is ready"
      }
    >
      {step === 0 && (
        <ParticipantRequestPasteStep
          error={wizard.requestError}
          isChecking={wizard.isChecking}
          onChange={wizard.changeRequestInput}
          onContinue={() => void wizard.continueWithRequest()}
          parsed={wizard.requestInput.parsed}
          raw={wizard.requestInput.raw}
        />
      )}
      {step === 1 && decodedRequest && (
        <ParticipantRequestReviewStep
          isExpired={wizard.isExpired}
          isLoading={isLoading}
          localAccounts={wizard.localParticipantAccounts}
          multisigAccount={wizard.multisigAccount}
          onBack={wizard.backToPaste}
          onSelectAccount={wizard.setSelectedSignerPkh}
          onSign={wizard.requestSignature}
          request={decodedRequest}
          selectedPkh={wizard.activeSignerPkh}
        />
      )}
      {step === 2 && (
        <ParticipantRequestShareStep
          hasAnotherLocalParticipant={wizard.hasAnotherLocalParticipant}
          onDone={wizard.finish}
          onSignAnotherParticipant={wizard.signAsAnotherParticipant}
          shareJson={wizard.shareJson}
        />
      )}
    </WizardShell>
  );
};
