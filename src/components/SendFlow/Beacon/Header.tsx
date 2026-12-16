import { type OperationRequestOutput } from "@tezos-x/octez.connect-wallet";
import { type AccountOperations, getOperationSigner } from "@amami/core";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
import { DappInfoCard } from "../../../utils/beacon/DappInfoCard";
import { NetworkLabel } from "../FormPageHeader";
import { SignPageHeader } from "../SignPageHeader";
import { type SignPageMode } from "../utils";

export const Header = ({
  operation,
  message,
  mode,
}: {
  operation: AccountOperations;
  message: OperationRequestOutput;
  mode: SignPageMode;
}) => (
  <SignPageHeader mode={mode} operationsType={operation.type} signer={getOperationSigner(operation)}>
    <NetworkLabel network={{ name: beaconNetworkName(message.network) }} />

    <div className="mbs-4">
      <DappInfoCard icon={message.appMetadata.icon} name={message.appMetadata.name} />
    </div>
  </SignPageHeader>
);
