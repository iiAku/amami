import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
} from "@amami/core";
import { Button, useDynamicModalActions } from "@amami/components";
import {
  multisigsActions,
  useAppDispatch,
  useGetNativePendingProposals,
} from "@amami/state";

import { CheckmarkIcon } from "../../../../assets/icons";
import { useIsExpired } from "../../../../hooks/useIsExpired";
import { useToast } from "../../../../hooks/useToast";
import { ConfirmationModal } from "../../../ConfirmationModal";
import { BatchOperationList } from "../../../OperationDetails/BatchOperationList";
import { NativeMultisigRequestWizardModal } from "../../../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";
import { MultisigParticipantRow } from "./MultisigParticipantRow";
import { MultisigPendingCard } from "./MultisigPendingCard";

const NativePendingProposalCard = ({
  account,
  proposal,
}: {
  account: NativeMultisigAccount;
  proposal: NativeMultisigPendingOperation;
}) => {
  const { openWith } = useDynamicModalActions();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const signedCount = account.signers.filter(signer =>
    proposal.signatureShares.some(share => share.participant === signer.pkh)
  ).length;
  const isExpired = useIsExpired(proposal.expiresAt);

  const cancelRequest = () => {
    dispatch(
      multisigsActions.removeNativePendingProposal({
        multisigAddress: proposal.multisigAddress,
        id: proposal.id,
      })
    );
    toast({
      description: "Signing request cancelled. You can create a new one when ready.",
      status: "success",
    });
  };

  const confirmCancelRequest = () =>
    void openWith(
      <ConfirmationModal
        buttonLabel="Cancel request"
        description="This will discard the signing request and any collected signatures. You can create a new request afterwards."
        onSubmit={cancelRequest}
        title="Cancel signing request"
      />
    );

  return (
    <MultisigPendingCard
      countLabel={isExpired ? "Expired" : `${signedCount} of ${account.signers.length}`}
      id={proposal.id}
      statusLabel="Signed"
      summary={<BatchOperationList operations={proposal.operations} />}
      testId={`native-multisig-pending-${proposal.id}`}
    >
      {account.signers.map(participant => {
        const signed = proposal.signatureShares.some(
          share => share.participant === participant.pkh
        );
        return (
          <MultisigParticipantRow address={participant} key={participant.pkh}>
            {signed ? (
              <div className="flex items-center gap-1 text-sm text-gray-300">
                <CheckmarkIcon className="block-4 inline-4" />
                Signed
              </div>
            ) : (
              <span className="text-sm text-gray-450">Awaiting signature</span>
            )}
          </MultisigParticipantRow>
        );
      })}
      <div className="mbs-2 flex justify-end gap-2">
        <Button
          data-testid={`cancel-native-request-${proposal.id}`}
          onClick={confirmCancelRequest}
          size="sm"
          type="button"
          variant="secondary"
        >
          Cancel request
        </Button>
        <Button
          data-testid={`continue-native-request-${proposal.id}`}
          onClick={() =>
            openWith(
              <NativeMultisigRequestWizardModal
                account={account}
                proposalId={proposal.id}
                role="coordinator"
              />,
              { size: "lg" }
            )
          }
          size="sm"
          type="button"
        >
          Continue request
        </Button>
      </div>
    </MultisigPendingCard>
  );
};

export const NativeMultisigPendingOperations = ({
  account,
}: {
  account: NativeMultisigAccount;
}) => {
  const getPendingProposals = useGetNativePendingProposals();
  const proposals = getPendingProposals(account);

  return (
    <div className="m-0 p-0">
      {proposals.map(proposal => (
        <NativePendingProposalCard
          account={account}
          key={proposal.id}
          proposal={proposal}
        />
      ))}
    </div>
  );
};
