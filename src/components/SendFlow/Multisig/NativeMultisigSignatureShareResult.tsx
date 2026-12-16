import { type NativeMultisigSignatureShare } from "@amami/core";
import { type Network, type RawPkh, parsePkh } from "@amami/tezos";
import { Button, Dialog, Textarea } from "@amami/components";

import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigSignatureShareResult = ({
  share,
  multisigAddress,
  network,
  isLoading,
  onCopy,
}: {
  share: NativeMultisigSignatureShare;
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
            description="Share this signature share with the multisig coordinator."
            mode="single"
            network={network}
            operationsType="native_multisig"
            title="Signature Share"
          />
        </div>
        <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
          <AddressField address={parsePkh(multisigAddress)} label="Multisig" />
          <Textarea
            readOnly
            aria-label="Signature share"
            className="mbs-4 font-mono text-xs min-block-24"
            data-testid="generated-signature-share"
            value={JSON.stringify(share, null, 2)}
          />
        </Dialog.Body>
        <Dialog.Footer className="shrink-0">
          <Button
            className="inline-full"
            data-testid="copy-generated-signature-share"
            loading={isLoading}
            onClick={onCopy}
            size="lg"
            type="button"
          >
            Copy signature share
          </Button>
        </Dialog.Footer>
      </div>
    </Dialog.Content>
  </Dialog.Positioner>
);
