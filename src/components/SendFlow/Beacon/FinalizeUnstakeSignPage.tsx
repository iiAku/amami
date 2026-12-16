import { getOperationSigner } from "@amami/core";
import { FormLabel } from "../../FormLabel";
import { useAccountTotalFinalizableUnstakeAmount } from "@amami/state";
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

export const FinalizeUnstakeSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);
  const totalFinalizableAmount = useAccountTotalFinalizableUnstakeAmount(
    getOperationSigner(operation)!.address.pkh
  );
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

              <FormLabel className="mbs-6">Finalize Unstake</FormLabel>
              <TezTile mutezAmount={totalFinalizableAmount} />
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
