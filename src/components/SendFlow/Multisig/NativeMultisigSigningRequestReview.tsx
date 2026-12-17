import { type NativeMultisigDecodedSigningRequest } from "@amami/core";
import { type Network, type RawPkh } from "@amami/tezos";
import { Button, Dialog } from "@amami/components";

import { NativeMultisigSigningRequestDetails } from "./NativeMultisigSigningRequestDetails";
import { SignPageHeader } from "../SignPageHeader";

export const NativeMultisigSigningRequestReview = ({
  accountPkh,
  isExpired,
  network,
  onBack,
  onSign,
  request,
}: {
  accountPkh: RawPkh;
  isExpired: boolean;
  network: Network;
  onBack: () => void;
  onSign: () => void;
  request: NativeMultisigDecodedSigningRequest;
}) => (
  <Dialog.Positioner>
    <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
      <form
        className="flex flex-1 flex-col min-block-0"
        onSubmit={event => {
          event.preventDefault();
          if (!isExpired) {
            onSign();
          }
        }}
      >
        <div className="shrink-0">
          <SignPageHeader
            description="Review the decoded operations and details before signing."
            mode="single"
            network={network}
            operationsType="native_multisig"
            title="Review Signing Request"
          />
        </div>
        <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
          <NativeMultisigSigningRequestDetails
            accountPkh={accountPkh}
            isExpired={isExpired}
            request={request}
          />
        </Dialog.Body>
        <Dialog.Footer className="shrink-0">
          <div className="flex gap-2 inline-full">
            <Button
              className="flex-1"
              onClick={onBack}
              size="lg"
              type="button"
              variant="tertiary"
            >
              Back
            </Button>
            <Button
              className="flex-1"
              data-testid="review-signing-request-submit"
              disabled={isExpired}
              size="lg"
              type="submit"
            >
              Sign request
            </Button>
          </div>
        </Dialog.Footer>
      </form>
    </Dialog.Content>
  </Dialog.Positioner>
);
