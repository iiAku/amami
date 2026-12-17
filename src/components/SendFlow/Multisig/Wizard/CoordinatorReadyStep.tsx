import { type NativeMultisigAccount } from "@amami/core";
import { formatPkh } from "@amami/tezos";

import { AddressField } from "../../AddressField";
import { PublicInfoRow } from "../../../PublicInfoRow";
import { JsonPacketBox } from "./JsonPacketBox";

export const CoordinatorReadyStep = ({
  account,
  readyJson,
}: {
  account: NativeMultisigAccount;
  readyJson?: string;
}) => (
  <>
    <div className="mbe-4 rounded-md bg-green/10 p-3">
      <h3 className="text-base font-semibold text-green-light">
        Multisig ready in your Amami
      </h3>
      <p className="mbs-1 text-sm text-gray-300">
        Send this JSON to every participant so their Amami also has the complete multisig.
      </p>
    </div>

    <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
    <PublicInfoRow
      copyLabel="Copy multisig proof"
      label="Reveal proof"
      testId="native-ready-proof"
      value={account.proof}
    />
    <div className="mbs-4">
      <p className="mbe-2 text-sm font-semibold text-gray-200">Participants</p>
      {account.signers.map(participant => (
        <p className="font-mono text-xs break-all text-gray-400" key={participant.pkh}>
          {participant.label?.trim() || formatPkh(participant.pkh, 8)} · {participant.pkh}
        </p>
      ))}
    </div>

    {readyJson ? (
      <div className="mbs-5">
        <JsonPacketBox
          copyLabel="Copy final JSON"
          testId="native-ready-json"
          title="JSON for each participant"
          value={readyJson}
        />
      </div>
    ) : null}
  </>
);
