import {
  type ImplicitAccount,
  type NativeMultisigParticipant,
  type NativeMultisigParticipantPacket,
} from "@amami/core";
import {
  Button,
  Checkbox,
  Field,
} from "@amami/components";

import { formatPkh } from "@amami/tezos";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { FormLabel } from "../../../FormLabel";
import { JsonPacketPasteField } from "./JsonPacketPasteField";
import { NativeMultisigParticipantCard } from "./NativeMultisigParticipantCard";

export const CoordinatorParticipantsStep = ({
  ownedTz4Accounts,
  selectedOwnedPkhs,
  toggleOwnedParticipant,
  participants,
  participantInput,
  participantInputError,
  changeParticipantPackage,
  addExternalParticipant,
  removeParticipant,
}: {
  ownedTz4Accounts: ImplicitAccount[];
  selectedOwnedPkhs: string[];
  toggleOwnedParticipant: (pkh: string) => void;
  participants: NativeMultisigParticipant[];
  participantInput: {
    raw: string;
    parsed?: NativeMultisigParticipantPacket;
    error?: string;
  };
  participantInputError?: string;
  changeParticipantPackage: (value: string) => void;
  addExternalParticipant: () => void;
  removeParticipant: (pkh: string) => void;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      All participants must sign every operation.
    </p>

    <Field.Root>
      <FormLabel size="sm">Your tz4 accounts</FormLabel>
      {ownedTz4Accounts.length === 0 ? (
        <p className="text-sm text-gray-450">
          No local tz4 account with a proof is available. You can still add external participants.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {ownedTz4Accounts.map(account => {
            const pkh = account.address.pkh;
            return (
              <div
                className="
                  flex items-center justify-between gap-3 rounded-md border
                  border-gray-800 bg-gray-800/40 p-3
                "
                key={pkh}
              >
                <Checkbox.Root
                  checked={selectedOwnedPkhs.includes(pkh)}
                  data-testid={`owned-participant-${pkh}`}
                  onCheckedChange={() => toggleOwnedParticipant(pkh)}
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <Checkbox.Label>
                    <span className="font-semibold text-gray-100">{account.label}</span>
                    <span className="block font-mono text-xs text-gray-450">
                      {formatPkh(pkh, 10)}
                    </span>
                  </Checkbox.Label>
                </Checkbox.Root>
              </div>
            );
          })}
        </div>
      )}
    </Field.Root>

    <div className="mbs-6">
      <p className="mbe-2 text-sm font-semibold text-gray-200">External participants</p>
      <JsonPacketPasteField
        error={participantInputError ?? participantInput.error}
        label="Participant package JSON"
        onChange={changeParticipantPackage}
        placeholder='{"type":"native-multisig-participant",...}'
        testId="participant-package-json"
        value={participantInput.raw}
      />
      <Button
        className="mbs-2 inline-full"
        data-testid="add-participant-button"
        disabled={!participantInput.parsed}
        onClick={addExternalParticipant}
        size="md"
        type="button"
        variant="secondary"
      >
        Add participant
      </Button>
    </div>

    <div className="mbs-6">
      <p className="mbe-2 text-sm font-semibold text-gray-200">
        Participants ({participants.length})
      </p>
      {participants.map(participant => (
        <NativeMultisigParticipantCard
          key={participant.pkh}
          onRemove={() => removeParticipant(participant.pkh)}
          participant={participant}
        />
      ))}
      {participants.length < 2 && (
        <FormErrorMessage data-testid="min-participants-error">
          Add at least 2 participants. Every participant must sign every operation.
        </FormErrorMessage>
      )}
    </div>
  </>
);
