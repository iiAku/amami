import { type NativeMultisigAccount } from "@amami/core";
import { Button, Dialog } from "@amami/components";

import { KeyIcon } from "../../../../assets/icons";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { FlowPageHeading } from "../../FormPageHeader";
import { CoordinatorInviteStep } from "./CoordinatorInviteStep";
import { CoordinatorParticipantsStep } from "./CoordinatorParticipantsStep";
import { CoordinatorProofFragmentsStep } from "./CoordinatorProofFragmentsStep";
import { CoordinatorReadyStep } from "./CoordinatorReadyStep";
import { CoordinatorReviewStep } from "./CoordinatorReviewStep";
import { ParticipantCompleteStep } from "./ParticipantCompleteStep";
import { ParticipantInviteStep } from "./ParticipantInviteStep";
import { ParticipantProofFragmentStep } from "./ParticipantProofFragmentStep";
import {
  ParticipantShareAccountNextButton,
  ParticipantShareAccountStep,
} from "./ParticipantShareAccountStep";
import { useNativeMultisigSetupWizard } from "./useNativeMultisigSetupWizard";
import { WizardPasswordPrompt } from "./WizardPasswordPrompt";
import { WizardShell } from "./WizardShell";

const TITLES = {
  coordinator: [
    ["Select participants", "Choose your tz4 accounts and add participant packages from other signers."],
    ["Review multisig", "Verify the aggregated tz4 address and participant list."],
    ["Share invite", "Share this JSON with every participant."],
    ["Collect proof fragments", "Every participant must provide a proof fragment for the group key."],
    ["Multisig ready", "Send the final JSON to every participant."],
  ],
  participant: [
    ["Share your tz4 account", "Copy your participant package and send it to the coordinator."],
    ["Add multisig invite", "Paste the invite JSON the coordinator sent you."],
    ["Generate proof fragment", "Sign the group public key with your participant tz4 account."],
    ["Complete multisig", "Paste the final JSON sent by the coordinator."],
  ],
} as const;

export const NativeMultisigSetupWizardModal = ({
  initialAccount,
}: {
  initialAccount?: NativeMultisigAccount;
}) => {
  const wizard = useNativeMultisigSetupWizard(initialAccount);
  const {
    role,
    chooseRole,
    step,
    steps,
    network,
    account,
    isCheckingSetupNetwork,
    setupNetworkError,
    isLoading,
    passwordAction,
    submitPassword,
  } = wizard;
  const allFragmentsReady =
    !!account && account.signers.every(signer => !!account.proofFragments?.[signer.pkh]);

  if (isCheckingSetupNetwork) {
    return (
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col" data-testid="native-multisig-network-checking">
          <Dialog.CloseTrigger aria-label="Close" />
          <FlowPageHeading
            icon={<KeyIcon className="block-6 inline-6" />}
            subTitle="Verifying the network saved for this setup."
            title="Native Multisig Setup"
          />
          <p className="mbs-4 text-sm text-gray-300" role="status">
            Verifying the network chain…
          </p>
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  if (setupNetworkError) {
    return (
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col" data-testid="native-multisig-network-mismatch">
          <Dialog.CloseTrigger aria-label="Close" />
          <FlowPageHeading
            icon={<KeyIcon className="block-6 inline-6" />}
            subTitle="Switch to the network saved for this setup."
            title="Native Multisig Setup"
          />
          <FormErrorMessage
            className="mbs-4"
            data-testid="native-multisig-network-error"
          >
            {setupNetworkError}
          </FormErrorMessage>
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  if (passwordAction) {
    return (
      <WizardPasswordPrompt
        isLoading={isLoading}
        onSubmit={password => void submitPassword(password)}
      />
    );
  }

  if (!role) {
    return (
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col" data-testid="native-multisig-role-chooser">
          <FlowPageHeading
            icon={<KeyIcon className="block-6 inline-6" />}
            subTitle="Choose how you want to use a native tz4 multisig."
            title="Native Multisig Setup"
          />
          <div className="mbs-6 flex flex-col gap-3">
            <Button
              className="justify-start inline-full"
              data-testid="setup-role-coordinator"
              onClick={() => chooseRole("coordinator")}
              size="lg"
              type="button"
            >
              Create multisig as coordinator
            </Button>
            <Button
              className="justify-start inline-full"
              data-testid="setup-role-participant"
              onClick={() => chooseRole("participant")}
              size="lg"
              type="button"
              variant="tertiary"
            >
              Join a multisig as participant
            </Button>
          </div>
          <Dialog.CloseTrigger aria-label="Close" />
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  const [title, subtitle] = TITLES[role][step] ?? ["Native Multisig", undefined];
  const roleLabel = role === "coordinator" ? "Coordinator" : "Participant";
  const onBack = (() => {
    if (role === "coordinator") {
      if (step === 0) {
        return wizard.backToRoleChooser;
      }
      if (step === 1) {
        return wizard.goBackToCoordinatorParticipants;
      }
      if (step === 3) {
        return () => void wizard.goBackToCoordinatorInvite();
      }
      return undefined;
    }
    if (step === 0) {
      return wizard.backToRoleChooser;
    }
    if (step === 1) {
      return wizard.goBackFromParticipantInvite;
    }
    return undefined;
  })();

  const coordinatorFooter = (() => {
    if (role !== "coordinator") {
      return undefined;
    }
    switch (step) {
      case 0:
        return (
          <Button
            className="inline-full"
            data-testid="review-multisig-button"
            disabled={wizard.freshParticipants.length < 2 || isLoading}
            loading={isLoading}
            onClick={() => void wizard.continueToCoordinatorReview()}
            size="lg"
            type="button"
          >
            Review multisig
          </Button>
        );
      case 1:
        return (
          <Button
            className="inline-full"
            data-testid="create-native-multisig-button"
            disabled={!!wizard.nameError || isLoading}
            onClick={wizard.createCoordinatorMultisig}
            size="lg"
            type="button"
          >
            Create multisig
          </Button>
        );
      case 2:
        return (
          <Button
            className="inline-full"
            data-testid="invite-done-button"
            disabled={!wizard.coordinatorInviteJson}
            onClick={wizard.markInviteShared}
            size="lg"
            type="button"
          >
            Done, I've sent it
          </Button>
        );
      case 4:
        return (
          <Button
            className="inline-full"
            data-testid="finish-coordinator-setup"
            disabled={!wizard.coordinatorReadyJson}
            onClick={wizard.finishCoordinatorSetup}
            size="lg"
            type="button"
          >
            Finish
          </Button>
        );
      default:
        return undefined;
    }
  })();

  return (
    <WizardShell
      currentStep={step}
      footer={coordinatorFooter}
      network={network}
      onBack={onBack}
      roleLabel={roleLabel}
      steps={steps}
      subtitle={subtitle}
      testId="native-multisig-setup-wizard"
      title={title}
    >
      {role === "coordinator" ? (
        <>
          {step === 0 && (
            <CoordinatorParticipantsStep
              addExternalParticipant={wizard.addExternalParticipant}
              changeParticipantPackage={wizard.changeParticipantPackage}
              ownedTz4Accounts={wizard.ownedTz4Accounts}
              participantInput={wizard.participantInput}
              participantInputError={wizard.participantInputDisplayError}
              participants={wizard.freshParticipants}
              removeParticipant={wizard.removeParticipant}
              selectedOwnedPkhs={wizard.selectedOwnedPkhs}
              toggleOwnedParticipant={wizard.toggleOwnedParticipant}
            />
          )}
          {step === 1 && wizard.aggregated && (
            <CoordinatorReviewStep
              aggregated={wizard.aggregated}
              changeName={wizard.changeName}
              creationError={wizard.creationError}
              name={wizard.name}
              nameError={wizard.nameError}
              participants={wizard.freshParticipants}
            />
          )}
          {step === 2 && account && (
            <CoordinatorInviteStep account={account} inviteJson={wizard.coordinatorInviteJson} />
          )}
          {step === 3 && account && (
            <CoordinatorProofFragmentsStep
              account={account}
              addCoordinatorFragment={wizard.addCoordinatorFragment}
              allFragmentsReady={allFragmentsReady}
              changeCoordinatorFragment={wizard.changeCoordinatorFragment}
              fragmentError={wizard.coordinatorFragmentDisplayError}
              fragmentInput={wizard.coordinatorFragmentInput}
              isLocalSigner={wizard.isCoordinatorLocalSigner}
              isLoading={isLoading}
              onAggregate={() => void wizard.aggregateAndSaveProof()}
              proofFragments={wizard.coordinatorProofFragments}
              startCoordinatorFragment={wizard.startCoordinatorFragment}
            />
          )}
          {step === 4 && account && (
            <CoordinatorReadyStep account={account} readyJson={wizard.coordinatorReadyJson} />
          )}
        </>
      ) : (
        <>
          {step === 0 && (
            <>
              <ParticipantShareAccountStep
                onSelectAccount={wizard.setShareAccountPkh}
                ownedTz4Accounts={wizard.ownedTz4Accounts}
                packageJson={wizard.participantPackageJson}
                selectedPkh={wizard.shareAccountPkh}
              />
            </>
          )}
          {step === 1 && (
            <ParticipantInviteStep
              error={wizard.inviteDisplayError}
              inviteReview={wizard.inviteReview}
              isChecking={wizard.isCheckingInvite}
              network={network}
              onAdd={wizard.addInvitedMultisig}
              onChange={wizard.changeInviteInput}
              onContinue={() => void wizard.continueParticipantInvite()}
              parsed={wizard.inviteInput.parsed}
              raw={wizard.inviteInput.raw}
            />
          )}
          {step === 2 && account && (
            <ParticipantProofFragmentStep
              allFragmentsReady={wizard.allParticipantFragmentsReady}
              fragmentJson={wizard.participantFragmentJson}
              generatedCount={wizard.generatedParticipantFragmentsCount}
              isLoading={isLoading}
              localAccounts={wizard.participantLocalAccounts}
              onContinue={wizard.continueParticipantToComplete}
              onGenerate={pkh => wizard.startParticipantFragment(pkh)}
              onSelectAccount={wizard.setParticipantSignerPkh}
              selectedHasFragment={wizard.selectedParticipantHasFragment}
              selectedPkh={wizard.selectedParticipantLocalPkh}
            />
          )}
          {step === 3 && account && (
            <ParticipantCompleteStep
              account={account}
              completed={wizard.completed}
              error={wizard.readyDisplayError}
              isLoading={isLoading}
              onChange={wizard.changeReadyInput}
              onFinish={wizard.finishCoordinatorSetup}
              onLater={wizard.participantDone}
              onSave={() => void wizard.completeParticipantMultisig()}
              parsed={wizard.readyInput.parsed}
              raw={wizard.readyInput.raw}
            />
          )}
        </>
      )}
      {role === "participant" && step === 0 && (
        <div className="mbs-4">
          <ParticipantShareAccountNextButton
            disabled={!wizard.participantPackageJson}
            onClick={() => wizard.goToStep(1)}
          />
        </div>
      )}
    </WizardShell>
  );
};
