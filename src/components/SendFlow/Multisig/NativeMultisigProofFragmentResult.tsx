import { type Network, type RawPkh, parsePkh } from "@amami/tezos";
import { Button, Dialog, Textarea } from "@amami/components";

import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigProofFragmentResult = ({
  fragment,
  multisigAddress,
  network,
  isLoading,
  onCopy,
}: {
  fragment: string;
  multisigAddress: RawPkh;
  network: Network;
  isLoading: boolean;
  onCopy: () => void;
}) => (
  <Dialog.Positioner>
    <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
      <div className="flex flex-1 flex-col min-block-0">
        <div className="shrink-0">
          <SignPageHeader
            description="Share this proof fragment with the multisig coordinator."
            mode="single"
            network={network}
            operationsType="native_multisig"
            title="Reveal Proof Fragment"
          />
        </div>
        <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
          <AddressField address={parsePkh(multisigAddress)} label="Multisig" />
          <Textarea
            readOnly
            aria-label="Proof fragment"
            className="mbs-4 font-mono text-xs min-block-24"
            data-testid="generated-proof-fragment"
            value={fragment}
          />
        </Dialog.Body>
        <Dialog.Footer className="shrink-0">
          <Button
            className="inline-full"
            data-testid="copy-generated-proof-fragment"
            loading={isLoading}
            onClick={onCopy}
            size="lg"
            type="button"
          >
            Copy fragment
          </Button>
        </Dialog.Footer>
      </div>
    </Dialog.Content>
  </Dialog.Positioner>
);
