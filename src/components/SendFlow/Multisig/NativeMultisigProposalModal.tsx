import { type NativeMultisigAccount } from "@amami/core";
import { Button, Dialog } from "@amami/components";

import { NativeMultisigProposalSummary } from "./NativeMultisigProposalSummary";
import { ProposalExchangeSection } from "./ProposalExchangeSection";
import { ProposalParticipantsList } from "./ProposalParticipantsList";
import { useNativeMultisigProposal } from "./useNativeMultisigProposal";
import { EnterPassword } from "../../Onboarding/masterPassword/password/EnterPassword";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigProposalModal = ({
  account,
  proposalId,
}: {
  account: NativeMultisigAccount;
  proposalId: string;
}) => {
  const {
    proposal,
    network,
    isExpired,
    isLoading,
    passwordFor,
    setPasswordFor,
    isOwnedBlsAccount,
    hasExternalParticipants,
    importValue,
    setImportValue,
    allSigned,
    signAsParticipant,
    copySignatureShare,
    importShare,
    submit,
    copyRequest,
    discard,
  } = useNativeMultisigProposal(account, proposalId);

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

  if (passwordFor) {
    return (
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.CloseTrigger aria-label="Close" />
          <EnterPassword
            isLoading={isLoading}
            onSubmit={password => void signAsParticipant(passwordFor, password)}
          />
        </Dialog.Content>
      </Dialog.Positioner>
    );
  }

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <form
          className="flex flex-1 flex-col min-block-0"
          onSubmit={event => event.preventDefault()}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Collect every participant's signature share and submit the operation."
              mode={proposal.operations.length > 1 ? "batch" : "single"}
              network={network}
              operationsType="native_multisig"
              title="Native Multisig Request"
            />
          </div>
          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <NativeMultisigProposalSummary
              account={account}
              isExpired={isExpired}
              proposal={proposal}
            />
            <ProposalParticipantsList
              account={account}
              isOwnedBlsAccount={isOwnedBlsAccount}
              onCopyShare={share => void copySignatureShare(share)}
              onSignRequest={setPasswordFor}
              proposal={proposal}
            />
            {hasExternalParticipants && (
              <ProposalExchangeSection
                importValue={importValue}
                isLoading={isLoading}
                onCopyRequest={() => void copyRequest()}
                onImport={() => void importShare()}
                onImportValueChange={setImportValue}
              />
            )}
            <Button
              className="mbs-2 inline-full"
              disabled={isLoading}
              onClick={discard}
              size="sm"
              type="button"
              variant="unstyled"
            >
              Discard request
            </Button>
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={!allSigned || isExpired}
              loading={isLoading}
              onClick={() => void submit()}
              size="lg"
              type="button"
            >
              Submit operation
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
