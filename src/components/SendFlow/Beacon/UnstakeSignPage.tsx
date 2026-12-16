import { FormLabel } from "../../FormLabel";
import { type Unstake, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AddressTile } from "../../AddressTile/AddressTile";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const UnstakeSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { amount: mutezAmount } = operation.operations[0] as Unstake;

  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <Header message={message} mode="single" operation={operation} />
            <Dialog.Body>
              <div className="mbs-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-6">From</FormLabel>
              <AddressTile address={operation.sender.address} />

              <FormLabel className="mbs-6">Unstake</FormLabel>
              <TezTile mutezAmount={mutezAmount} />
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
