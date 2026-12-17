import { type NativeMultisigAccount } from "@amami/core";
import { Dialog } from "@amami/components";

import { EnterPassword } from "../../../Onboarding/masterPassword/password/EnterPassword";
import { CoordinatorRequestShareStep } from "./CoordinatorRequestShareStep";
import { CoordinatorRequestSignaturesStep } from "./CoordinatorRequestSignaturesStep";
import { useCoordinatorRequestWizard } from "./useCoordinatorRequestWizard";
import { WizardShell } from "./WizardShell";

const STEPS = ["Review", "Share", "Signatures", "Send"];

export const CoordinatorRequestWizard = ({
  account,
  proposalId,
}: {
  account: NativeMultisigAccount;
  proposalId: string;
}) => {
  const wizard = useCoordinatorRequestWizard({ account, proposalId });
  const {
    proposal,
    currentAccount,
    network,
    step,
    isExpired,
    isLoading,
    passwordOpen,
    submitPassword,
  } = wizard;

  if (!proposal) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <div className="p-6 text-center text-sm text-gray-300">
            This signing request is no longer available.
          </div>
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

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
      network={network}
      roleLabel="Coordinator"
      steps={STEPS}
      subtitle={
        step === 1
          ? "Send this JSON to every participant to collect signature shares."
          : "Sign with local participants or paste external signature shares."
      }
      testId="native-multisig-request-wizard"
      title={step === 1 ? "Share signing request" : "Collect signatures"}
    >
      {step === 1 ? (
        <CoordinatorRequestShareStep
          account={currentAccount}
          localSignerPkhs={wizard.localSignerPkhs}
          onNext={wizard.goToCollectStep}
          onSignLocal={wizard.signLocalFromShareStep}
          proposal={proposal}
          requestJson={wizard.requestJson}
          requestJsonError={wizard.requestJsonError}
        />
      ) : (
        <CoordinatorRequestSignaturesStep
          account={currentAccount}
          addExternalShare={wizard.addExternalShare}
          allSigned={wizard.allSigned}
          changeShareInput={wizard.changeShareInput}
          isExpired={isExpired}
          isLoading={isLoading}
          localSignerPkhs={wizard.localSignerPkhs}
          onRegenerate={() => void wizard.regenerateRequest()}
          onSignSelected={wizard.signSelectedLocals}
          onSubmit={() => void wizard.submitOperation()}
          proposal={proposal}
          selectedLocalPkhs={wizard.selectedLocalPkhs}
          shareError={wizard.shareError}
          shareInput={wizard.shareInput}
          signedCount={wizard.signedCount}
          toggleLocalSigner={wizard.toggleLocalSigner}
        />
      )}
    </WizardShell>
  );
};
