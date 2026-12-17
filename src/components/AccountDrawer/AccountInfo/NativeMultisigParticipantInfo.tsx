import { type NativeMultisigParticipant } from "@amami/core";

import { PublicInfoRow } from "../../PublicInfoRow";

export const NativeMultisigParticipantInfo = ({
  participant,
  index,
}: {
  participant: NativeMultisigParticipant;
  index: number;
}) => {
  const prefix = `participant-${index}`;
  const number = index + 1;

  return (
    <div
      className="mbs-3 rounded-md border border-gray-800 px-3"
      data-testid={prefix}
    >
      <p className="mbs-2 font-mono text-xs text-gray-400">Participant {number}</p>
      <PublicInfoRow
        copyLabel={`Copy participant ${number} address`}
        label="Address"
        testId={`${prefix}-address`}
        value={participant.pkh}
      />
      <PublicInfoRow
        copyLabel={`Copy participant ${number} public key`}
        label="Public key"
        testId={`${prefix}-public-key`}
        value={participant.publicKey}
      />
      <PublicInfoRow
        className="last:border-transparent"
        copyLabel={`Copy participant ${number} proof`}
        label="Proof"
        testId={`${prefix}-proof`}
        value={participant.proof}
      />
    </div>
  );
};
