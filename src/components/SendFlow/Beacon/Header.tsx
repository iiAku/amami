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
    <div className="mbs-2.5 flex items-center">
      <h2 className="me-1 text-sm font-semibold text-gray-450">Network:</h2>
      <p className="text-sm text-gray-400">{capitalize(beaconNetworkName(message.network))}</p>
    </div>

    <div className="mbs-4 flex items-center rounded-sm bg-gray-800 p-3.75">
      <AspectRatio className="me-3 inline-7.5" ratio={1}>
        <Image className="rounded-sm" src={message.appMetadata.icon} />
      </AspectRatio>
      <h2 className="text-sm font-semibold">{message.appMetadata.name}</h2>
    </div>
  </SignPageHeader>
);
