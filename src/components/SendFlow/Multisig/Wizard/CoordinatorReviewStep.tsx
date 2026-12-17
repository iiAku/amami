import { type NativeMultisigParticipant } from "@amami/core";
import { Field, Input } from "@amami/components";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { FormLabel } from "../../../FormLabel";
import { AddressField } from "../../AddressField";
import { PublicInfoRow } from "../../../PublicInfoRow";
import { MultisigThreshold } from "../../MultisigAccount/MultisigThreshold";
import { NativeMultisigParticipantCard } from "./NativeMultisigParticipantCard";

export const CoordinatorReviewStep = ({
  name,
  changeName,
  nameError,
  aggregated,
  participants,
  creationError,
}: {
  name: string;
  changeName: (value: string) => void;
  nameError?: string;
  aggregated: { address: Parameters<typeof AddressField>[0]["address"]; publicKey: string };
  participants: NativeMultisigParticipant[];
  creationError?: string;
}) => (
  <>
    <Field.Root invalid={!!nameError}>
      <FormLabel size="sm">Local multisig name</FormLabel>
      <Input
        data-testid="native-multisig-name"
        onChange={event => changeName(event.target.value)}
        placeholder="Native Multisig"
        value={name}
      />
      {nameError && <FormErrorMessage data-testid="native-multisig-name-error">{nameError}</FormErrorMessage>}
    </Field.Root>

    <div className="mbs-5">
      <AddressField address={aggregated.address} label="Multisig address (tz4)" />
      <PublicInfoRow
        copyLabel="Copy public key"
        label="Public key"
        testId="native-multisig-review-public-key"
        value={aggregated.publicKey}
      />
    </div>

    <div className="mbs-5">
      <p className="mbe-2 text-sm font-semibold text-gray-200">Participants</p>
      {participants.map(participant => (
        <NativeMultisigParticipantCard key={participant.pkh} participant={participant} />
      ))}
      <div className="mbs-3 flex justify-end">
        <MultisigThreshold
          label="Signatures required:"
          signersAmount={participants.length}
          testId="native-multisig-review-threshold"
          threshold={participants.length}
        />
      </div>
    </div>

    {creationError && (
      <FormErrorMessage data-testid="native-multisig-create-error">
        {creationError}
      </FormErrorMessage>
    )}

  </>
);
