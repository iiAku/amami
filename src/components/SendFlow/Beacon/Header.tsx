import { type OperationRequestOutput } from "@tezos-x/octez.connect-wallet";
import { type AccountOperations } from "@amami/core";
import { AspectRatio, Image } from "@amami/components";

import { capitalize } from "@amami/utils";

import { beaconNetworkName } from "../../../utils/beacon/beacon-network";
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
  <SignPageHeader mode={mode} operationsType={operation.type} signer={operation.signer}>
    <div className="mbs-3 flex items-center justify-between rounded-md bg-gray-800 px-3 py-2">
      <span className="font-mono text-xs text-gray-400">Network</span>
      <span className="text-sm font-medium text-gray-200" data-testid="network">
        {capitalize(beaconNetworkName(message.network))}
      </span>
    </div>

    <div className="mbs-4 flex items-center rounded-sm bg-gray-800 p-3.75">
      <AspectRatio className="me-3 inline-7.5" ratio={1}>
        <Image className="rounded-sm" src={message.appMetadata.icon} />
      </AspectRatio>
      <h2 className="text-sm font-semibold">{message.appMetadata.name}</h2>
    </div>
  </SignPageHeader>
);
