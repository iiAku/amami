import { type SecretKeyAccount } from "@amami/core";
import { type Network } from "@amami/tezos";
import { Button, Dialog, Textarea } from "@amami/components";

import { AddressField } from "../AddressField";
import { SignPageHeader } from "../SignPageHeader";
import { FormErrorMessage } from "../../FormErrorMessage";

export const NativeMultisigSigningRequestPaste = ({
  account,
  error,
  isChecking,
  network,
  onRawRequestChange,
  onSubmit,
  rawRequest,
}: {
  account: SecretKeyAccount;
  error?: string;
  isChecking: boolean;
  network: Network;
  onRawRequestChange: (value: string) => void;
  onSubmit: () => void;
  rawRequest: string;
}) => (
  <Dialog.Positioner>
    <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
      <form
        className="flex flex-1 flex-col min-block-0"
        onSubmit={event => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="shrink-0">
          <SignPageHeader
            description="Paste a native multisig signing request to create your signature share."
            mode="single"
            network={network}
            operationsType="native_multisig"
            title="Sign Operation Request"
          />
        </div>
        <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
          <AddressField address={account.address} label="Account" />
          <p className="mbs-4 text-sm text-gray-400">
            A coordinator can share a signing request from the multisig. Paste it here to sign
            with this account.
          </p>
          <Textarea
            aria-label="Signing request"
            className="mbs-3 font-mono text-xs min-block-24"
            data-testid="signing-request"
            onChange={event => onRawRequestChange(event.target.value)}
            placeholder='{"type":"native-multisig-request",...}'
            value={rawRequest}
          />
          {error && (
            <FormErrorMessage data-testid="signing-request-error">
              {error}
            </FormErrorMessage>
          )}
        </Dialog.Body>
        <Dialog.Footer className="shrink-0">
          <Button
            className="inline-full"
            disabled={!rawRequest.trim() || isChecking}
            loading={isChecking}
            size="lg"
            type="submit"
          >
            Continue
          </Button>
        </Dialog.Footer>
      </form>
    </Dialog.Content>
  </Dialog.Positioner>
);
