import { type NativeMultisigAccount } from "@amami/core";

import { AddressField } from "../../AddressField";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { JsonPacketBox } from "./JsonPacketBox";

export const CoordinatorInviteStep = ({
  account,
  inviteJson,
}: {
  account: NativeMultisigAccount;
  inviteJson?: string;
}) => (
  <>
    <p className="mbe-4 text-sm text-gray-400">
      With this JSON each participant can add the multisig to their Amami and generate their
      proof fragment.
    </p>
    <AddressField address={account.address} label="Multisig" pkhVisibleChars={10} />
    {inviteJson ? (
      <div className="mbs-5">
        <JsonPacketBox
          copyLabel="Copy invite JSON"
          testId="native-invite-json"
          title="JSON for each participant"
          value={inviteJson}
        />
      </div>
    ) : (
      <FormErrorMessage data-testid="native-invite-error">
        Could not build the invite JSON. Check the selected network and try again.
      </FormErrorMessage>
    )}
  </>
);
