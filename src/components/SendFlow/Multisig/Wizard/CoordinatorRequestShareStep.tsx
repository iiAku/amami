import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
} from "@amami/core";
import { formatPkh } from "@amami/tezos";
import { Button } from "@amami/components";

import { AddressField } from "../../AddressField";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { JsonPacketBox } from "./JsonPacketBox";

export const CoordinatorRequestShareStep = ({
  account,
  proposal,
  requestJson,
  requestJsonError,
  localSignerPkhs,
  onSignLocal,
  onNext,
}: {
  account: NativeMultisigAccount;
  proposal: NativeMultisigPendingOperation;
  requestJson?: string;
  requestJsonError?: string;
  localSignerPkhs: string[];
  onSignLocal: (pkh: string) => void;
  onNext: () => void;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      Send this JSON to every participant. Each participant returns a signature share JSON.
    </p>
    <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
    <div className="mbs-4">
      <p className="mbe-1 font-mono text-xs text-gray-400">Request ID</p>
      <p className="font-mono text-xs break-all text-gray-200" data-testid="native-request-id">
        {proposal.id}
      </p>
    </div>
    {requestJson ? (
      <div className="mbs-4">
        <JsonPacketBox
          copyLabel="Copy request JSON"
          testId="native-request-json"
          title="JSON for each participant"
          value={requestJson}
        />
      </div>
    ) : (
      <FormErrorMessage data-testid="native-request-json-error">
        {requestJsonError ?? "Could not build the signing request JSON."}
      </FormErrorMessage>
    )}

    <div className="mbs-5">
      <p className="mbe-2 text-sm font-semibold text-gray-200">Participants</p>
      {account.signers.map(participant => {
        const share = proposal.signatureShares.find(
          item => item.participant === participant.pkh
        );
        const local = localSignerPkhs.includes(participant.pkh);
        return (
          <div
            className="
              flex items-center justify-between gap-3 border-bs border-gray-800
              py-2.5
              first:border-transparent
            "
            data-testid={`request-participant-row-${participant.pkh}`}
            key={participant.pkh}
          >
            <div className="min-inline-0">
              <p className="truncate text-sm font-semibold text-gray-100">
                {participant.label?.trim() || formatPkh(participant.pkh, 8)}
              </p>
              <p className="font-mono text-xs text-gray-450">
                {formatPkh(participant.pkh, 10)}
              </p>
            </div>
            {share ? (
              <span className="text-xs text-green-light">Signed</span>
            ) : local ? (
              <Button
                data-testid={`share-sign-local-${participant.pkh}`}
                onClick={() => onSignLocal(participant.pkh)}
                size="sm"
                type="button"
                variant="secondary"
              >
                Sign
              </Button>
            ) : (
              <span className="text-xs text-gray-450">Awaiting signature</span>
            )}
          </div>
        );
      })}
    </div>

    <Button
      className="mbs-5 inline-full"
      data-testid="continue-to-signatures-button"
      disabled={!requestJson}
      onClick={onNext}
      size="lg"
      type="button"
    >
      Next: collect signatures
    </Button>
  </>
);
