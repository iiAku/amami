import { type NativeMultisigDecodedSigningRequest } from "@amami/core";
import {
  type RawPkh,
  parseImplicitPkh,
  parsePkh,
  prettyTezAmount,
} from "@amami/tezos";

import { MultisigParticipantRow } from "../../AccountDrawer/AssetsPanel/MultisigPendingOperations/MultisigParticipantRow";
import { DetailRow } from "../../DetailRow";
import { FormLabel } from "../../FormLabel";
import { AddressField } from "../AddressField";
import { NativeMultisigSigningOperation } from "./NativeMultisigSigningOperation";

export const NativeMultisigSigningRequestDetails = ({
  accountPkh,
  isExpired,
  request,
}: {
  accountPkh: RawPkh;
  isExpired: boolean;
  request: NativeMultisigDecodedSigningRequest;
}) => (
  <div data-testid="signing-request-review">
    <AddressField address={parsePkh(request.multisigAddress)} label="Multisig" />

    {isExpired && (
      <p
        className="mbs-3 rounded-md bg-orange/10 p-3 text-sm text-orange-light"
        data-testid="signing-request-expired"
      >
        This signing request has expired. Ask the coordinator for a new request.
      </p>
    )}

    <div className="mbs-5">
      <DetailRow
        data-testid="signing-request-id"
        label="Request ID"
        value={<span className="font-mono">{request.id}</span>}
      />
      <DetailRow
        data-testid="signing-request-network"
        label="Network"
        value={
          <span className="font-mono">
            {request.networkName}
            {request.chainId ? ` · ${request.chainId}` : ""}
          </span>
        }
      />
      <DetailRow
        data-testid="signing-request-fee"
        label="Fee"
        value={
          <span className="font-mono" data-testid="signing-request-fee-value">
            {prettyTezAmount(request.totalFee)}
          </span>
        }
      />
      {request.expiresAt !== undefined && (
        <DetailRow
          data-testid="signing-request-expires"
          label="Expires"
          value={
            <span className="font-mono">
              {new Date(request.expiresAt).toLocaleString()}
            </span>
          }
        />
      )}
      <DetailRow
        className="border-transparent"
        label="Operations"
        value={<span className="font-mono">{request.contents.length}</span>}
      />
    </div>

    <div className="mbs-5" data-testid="decoded-signing-operations">
      <p className="mbe-1 font-mono text-xs text-gray-400">Decoded operations</p>
      <p className="text-xs text-gray-450">
        Decoded from the exact bytes this account will sign.
      </p>
      <div className="mbs-3 flex flex-col">
        {request.contents.map((content, index) => (
          <NativeMultisigSigningOperation
            index={index}
            key={index}
            operation={content}
          />
        ))}
      </div>
    </div>

    <div className="mbs-5">
      <FormLabel size="sm">Participants</FormLabel>
      <div className="mbs-2 flex flex-col">
        {request.participants.map(pkh => (
          <MultisigParticipantRow
            address={parseImplicitPkh(pkh)}
            key={pkh}
            pkhVisibleChars={8}
          >
            {pkh === accountPkh && (
              <span className="text-xs text-green">This account</span>
            )}
          </MultisigParticipantRow>
        ))}
      </div>
    </div>
  </div>
);
