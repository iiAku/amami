import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
} from "@amami/core";
import { formatPkh } from "@amami/tezos";
import { Button, Checkbox } from "@amami/components";

import { JsonPacketPasteField } from "./JsonPacketPasteField";

const ParticipantSignatureRow = ({
  isLocal,
  isSelected,
  onToggleSelect,
  participant,
  share,
}: {
  isLocal: boolean;
  isSelected: boolean;
  onToggleSelect: () => void;
  participant: NativeMultisigAccount["signers"][number];
  share?: NativeMultisigSignatureShare;
}) => (
  <div
    className="
      flex items-center justify-between gap-3 border-bs border-gray-800 py-2.5
      first:border-transparent
    "
    data-testid={`signature-participant-row-${participant.pkh}`}
  >
    {isLocal && !share ? (
      <Checkbox.Root
        checked={isSelected}
        data-testid={`select-local-signer-${participant.pkh}`}
        onCheckedChange={onToggleSelect}
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>
          <span className="text-sm font-semibold text-gray-100">
            {participant.label?.trim() || formatPkh(participant.pkh, 8)}
          </span>
          <span className="block font-mono text-xs text-gray-450">
            {formatPkh(participant.pkh, 10)}
          </span>
        </Checkbox.Label>
      </Checkbox.Root>
    ) : (
      <div className="min-inline-0">
        <p className="truncate text-sm font-semibold text-gray-100">
          {participant.label?.trim() || formatPkh(participant.pkh, 8)}
        </p>
        <p className="font-mono text-xs text-gray-450">
          {formatPkh(participant.pkh, 10)}
        </p>
      </div>
    )}
    {share ? (
      <span className="text-xs text-green-light">Signed</span>
    ) : (
      <span className="text-xs text-gray-450">Pending</span>
    )}
  </div>
);

export const CoordinatorRequestSignaturesStep = ({
  account,
  proposal,
  selectedLocalPkhs,
  localSignerPkhs,
  signedCount,
  allSigned,
  isExpired,
  isLoading,
  shareInput,
  shareError,
  changeShareInput,
  addExternalShare,
  toggleLocalSigner,
  onSignSelected,
  onRegenerate,
  onSubmit,
}: {
  account: NativeMultisigAccount;
  proposal: NativeMultisigPendingOperation;
  selectedLocalPkhs: string[];
  localSignerPkhs: string[];
  signedCount: number;
  allSigned: boolean;
  isExpired: boolean;
  isLoading: boolean;
  shareInput: { raw: string; parsed?: unknown; error?: string };
  shareError?: string;
  changeShareInput: (value: string) => void;
  addExternalShare: () => void;
  toggleLocalSigner: (pkh: string) => void;
  onSignSelected: () => void;
  onRegenerate: () => void;
  onSubmit: () => void;
}) => (
  <>
    <div className="mbe-4 flex items-center justify-between gap-3">
      <div>
        <p className="font-mono text-xs text-gray-450">Request ID</p>
        <p className="font-mono text-xs break-all text-gray-200" data-testid="native-request-id">
          {proposal.id}
        </p>
      </div>
      <p
        className="
          rounded-md bg-gray-800 px-2 py-1 font-mono text-xs text-gray-200
        "
        data-testid="native-request-signature-count"
      >
        {signedCount} of {account.signers.length} signatures
      </p>
    </div>

    {isExpired && (
      <>
        <p
          className="
            mbs-3 rounded-md bg-orange/10 p-3 text-sm text-orange-light
          "
          data-testid="native-request-expired"
        >
          This request has expired. Generate a new request with the same operations.
        </p>
        <Button
          className="mbs-2 inline-full"
          data-testid="regenerate-request-button"
          disabled={isLoading}
          loading={isLoading}
          onClick={onRegenerate}
          size="md"
          type="button"
          variant="secondary"
        >
          Generate new request
        </Button>
      </>
    )}

    <div className="mbs-4 flex flex-col">
      {account.signers.map(participant => {
        const share = proposal.signatureShares.find(
          item => item.participant === participant.pkh
        );
        const local = localSignerPkhs.includes(participant.pkh);
        return (
          <ParticipantSignatureRow
            isLocal={local}
            isSelected={selectedLocalPkhs.includes(participant.pkh)}
            key={participant.pkh}
            onToggleSelect={() => toggleLocalSigner(participant.pkh)}
            participant={participant}
            share={share}
          />
        );
      })}
    </div>

    <Button
      className="mbs-3 inline-full"
      data-testid="sign-selected-participants-button"
      disabled={selectedLocalPkhs.length === 0 || isExpired || isLoading}
      onClick={onSignSelected}
      size="md"
      type="button"
      variant="secondary"
    >
      Sign selected with password
    </Button>

    <div className="mbs-5">
      <p className="mbe-2 text-sm font-semibold text-gray-200">
        External participant signature shares
      </p>
      <JsonPacketPasteField
        error={shareError ?? shareInput.error}
        label="Signature share JSON"
        onChange={changeShareInput}
        placeholder='{"type":"native-multisig-signature-share",...}'
        testId="signature-share-json"
        value={shareInput.raw}
      />
      <Button
        className="mbs-2 inline-full"
        data-testid="add-signature-share-button"
        disabled={!shareInput.parsed || isExpired || isLoading}
        loading={isLoading}
        onClick={addExternalShare}
        size="md"
        type="button"
        variant="secondary"
      >
        Add signature share
      </Button>
    </div>

    <Button
      className="mbs-5 inline-full"
      data-testid="submit-native-request-button"
      disabled={!allSigned || isExpired || isLoading}
      loading={isLoading}
      onClick={onSubmit}
      size="lg"
      type="button"
    >
      Submit operation
    </Button>
  </>
);
