import { type NativeMultisigInvite } from "@amami/core";
import { Button } from "@amami/components";

import { type Network } from "@amami/tezos";

import { AddressField } from "../../AddressField";
import { DetailRow } from "../../../DetailRow";
import { JsonPacketPasteField } from "./JsonPacketPasteField";
import { NativeMultisigParticipantCard } from "./NativeMultisigParticipantCard";

const InviteReview = ({
  invite,
  network,
  onBack,
  onAdd,
}: {
  invite: NativeMultisigInvite;
  network: Network;
  onBack: () => void;
  onAdd: () => void;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      Review the multisig before adding it to your Amami.
    </p>
    <AddressField address={{ type: "implicit", pkh: invite.address }} label="Multisig" />
    <div className="mbs-4">
      <DetailRow label="Name" value={<span className="text-sm">{invite.label}</span>} />
      <DetailRow
        label="Network"
        value={<span className="font-mono text-xs">{network.name}</span>}
      />
      <DetailRow
        className="border-transparent"
        label="Threshold"
        value={<span className="font-mono text-xs">{invite.threshold} of {invite.participants.length}</span>}
      />
    </div>
    <div className="mbs-4">
      <p className="mbe-2 text-sm font-semibold text-gray-200">Participants</p>
      {invite.participants.map(participant => (
        <NativeMultisigParticipantCard
          key={participant.address}
          participant={{
            type: "implicit",
            pkh: participant.address,
            publicKey: participant.publicKey,
            proof: participant.proof,
            label: participant.label,
          }}
        />
      ))}
    </div>
    <div className="flex gap-2 inline-full">
      <Button className="flex-1" onClick={onBack} size="lg" type="button" variant="tertiary">
        Back
      </Button>
      <Button
        className="flex-1"
        data-testid="add-invited-multisig"
        onClick={onAdd}
        size="lg"
        type="button"
      >
        Add multisig to my Amami
      </Button>
    </div>
  </>
);

export const ParticipantInviteStep = ({
  raw,
  error,
  parsed,
  isChecking,
  inviteReview,
  network,
  onChange,
  onContinue,
  onBackToPaste,
  onAdd,
}: {
  raw: string;
  error?: string;
  parsed?: NativeMultisigInvite;
  isChecking: boolean;
  inviteReview?: NativeMultisigInvite;
  network: Network;
  onChange: (value: string) => void;
  onContinue: () => void;
  onBackToPaste: () => void;
  onAdd: () => void;
}) =>
  inviteReview ? (
    <InviteReview
      invite={inviteReview}
      network={network}
      onAdd={onAdd}
      onBack={onBackToPaste}
    />
  ) : (
    <>
      <p className="mbe-4 text-sm text-gray-400">
        Paste the invite JSON the coordinator sent you. It starts with
        {" "}<span className="font-mono text-xs">native-multisig-invite</span>.
      </p>
      <JsonPacketPasteField
        error={error}
        label="Multisig invite JSON"
        onChange={onChange}
        placeholder='{"type":"native-multisig-invite",...}'
        testId="native-invite-input"
        value={raw}
      />
      <Button
        className="mbs-4 inline-full"
        data-testid="continue-invite-button"
        disabled={!parsed || isChecking}
        loading={isChecking}
        onClick={onContinue}
        size="lg"
        type="button"
      >
        Continue
      </Button>
    </>
  );
