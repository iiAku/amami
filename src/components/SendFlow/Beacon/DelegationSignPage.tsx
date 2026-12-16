import { FormLabel } from "../../FormLabel";
import { type Delegation, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const DelegationSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { recipient } = operation.operations[0] as Delegation;

  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <FormLabel>From</FormLabel>
              <AddressTile address={getOperationSigner(operation)!.address} />

              <div className="mbs-3 mbe-6 flex items-center justify-end px-1">
                <div className="flex items-center">
                  <SignPageFee fee={fee} />
                </div>
              </div>

              <FormLabel>To</FormLabel>
              <AddressTile address={recipient} />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
              <SignButton
                isLoading={isSigning}
                network={network}
                onSubmit={onSign}
                signer={getOperationSigner(operation)!}
                text={headerText(operation.type, "single")}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
