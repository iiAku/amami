import { getOperationSigner } from "@amami/core";
import { FormLabel } from "../../FormLabel";
import { Dialog } from "@amami/components";

import { type BigNumber } from "bignumber.js";
import { FormProvider } from "react-hook-form";

import { AddressField } from "../AddressField";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignOperationButton } from "../SignOperationButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

// TODO: test
export const SignPage = (props: SignPageProps<{ finalizableAmount: BigNumber }>) => {
  const {
    mode,
    operations,
    data: { finalizableAmount },
  } = props;
  const { isLoading, form, signer, onSign, onCreateNativeRequest, fee, network } = useSignPageHelpers(operations, mode);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <SignPageHeader
              {...props}
              network={network}
              operationsType={operations.type}
              signer={getOperationSigner(operations)}
              title="Finalize"
            />
            <Dialog.Body>
              <AddressField address={operations.sender.address} label="From" />

              <div className="my-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-4">Withdraw</FormLabel>
              <TezTile mutezAmount={finalizableAmount} />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
              <SignOperationButton
                onCreateNativeRequest={onCreateNativeRequest}
                operations={operations}
                isLoading={isLoading}
                network={network}
                onSubmit={onSign}
                signer={signer}
                text={headerText(operations.type, mode)}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
