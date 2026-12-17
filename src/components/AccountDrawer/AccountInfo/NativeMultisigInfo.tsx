import { type NativeMultisigAccount } from "@amami/core";

import { NativeMultisigParticipantInfo } from "./NativeMultisigParticipantInfo";
import { PublicInfoRow } from "../../PublicInfoRow";

export const NativeMultisigInfo = ({ account }: { account: NativeMultisigAccount }) => (
  <>
    <PublicInfoRow
      copyLabel="Copy public key"
      label="Public key"
      testId="multisig-public-key"
      value={account.publicKey}
    />
    <PublicInfoRow
      copyLabel="Copy reveal proof"
      emptyText="Not collected yet"
      label="Reveal proof"
      testId="multisig-reveal-proof"
      value={account.proof}
    />
    <PublicInfoRow label="Scheme" testId="multisig-scheme" value="N-of-N" />
    <PublicInfoRow
      label="Signatures required"
      testId="multisig-threshold"
      value={`${account.threshold} of ${account.signers.length}`}
    />
    <p className="mbs-5 mbe-1 font-mono text-xs text-gray-400">Participants</p>
    {account.signers.map((participant, index) => (
      <NativeMultisigParticipantInfo
        index={index}
        key={participant.pkh}
        participant={participant}
      />
    ))}
  </>
);
