import { getOperationSigner } from "@amami/core";
import { FormLabel } from "../../FormLabel";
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

export const UndelegationSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, form, fee } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <FormLabel>From</FormLabel>
              <AddressTile address={getOperationSigner(operation)!.address} />

              <div className="mbs-3 flex items-center justify-end px-1">
                <SignPageFee fee={fee} />
              </div>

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
