import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
  type SecretKeyAccount,
} from "@amami/core";
import { type RawPkh } from "@amami/tezos";
import { Button } from "@amami/components";

import { CheckmarkIcon } from "../../../assets/icons";
import { MultisigParticipantRow } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigParticipantRow";

export const ProposalParticipantsList = ({
  account,
  isOwnedBlsAccount,
  onCopyShare,
  onSignRequest,
  proposal,
}: {
  account: NativeMultisigAccount;
  isOwnedBlsAccount: (pkh: RawPkh) => SecretKeyAccount | undefined;
  onCopyShare: (share: NativeMultisigSignatureShare) => void;
  onSignRequest: (pkh: RawPkh) => void;
  proposal: NativeMultisigPendingOperation;
}) => (
  <div className="mbs-5 flex flex-col">
    {account.signers.map(participant => {
      const share = proposal.signatureShares.find(
        ({ participant: pkh }) => pkh === participant.pkh
      );
      const owned = isOwnedBlsAccount(participant.pkh);
      return (
        <MultisigParticipantRow
          address={participant}
          key={participant.pkh}
          pkhVisibleChars={6}
        >
          {share ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 text-sm text-gray-300">
                <CheckmarkIcon className="block-4 inline-4" />
                Signed
              </div>
              {owned && (
                <Button
                  data-testid={`copy-share-${participant.pkh}`}
                  onClick={() => onCopyShare(share)}
                  size="sm"
                  type="button"
                  variant="tertiary"
                >
                  Copy share
                </Button>
              )}
            </div>
          ) : owned ? (
            <Button
              data-testid={`sign-request-${participant.pkh}`}
              onClick={() => onSignRequest(participant.pkh)}
              size="sm"
              type="button"
            >
              Sign
            </Button>
          ) : (
            <span className="text-sm text-gray-450">Awaiting signature</span>
          )}
        </MultisigParticipantRow>
      );
    })}
  </div>
);
