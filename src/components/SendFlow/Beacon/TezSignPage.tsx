import { FormLabel } from "../../FormLabel";
import { type TezTransfer, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const TezSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { amount: mutezAmount, recipient } = operation.operations[0] as TezTransfer;

  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content data-testid="TezSignPage">
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <TezTile mutezAmount={mutezAmount} />

              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-6">From </FormLabel>
              <AddressTile address={operation.sender.address} />

              <FormLabel className="mbs-6">To </FormLabel>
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
