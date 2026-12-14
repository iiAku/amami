import { FormLabel } from "../../FormLabel";
import { type Unstake } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressField } from "../AddressField";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";
// TODO: test
export const SignPage = (props: SignPageProps<{ stakedBalance: number }>) => {
  const {
    mode,
    operations,
    data: { stakedBalance },
  } = props;
  const { isLoading, form, signer, onSign, fee, network } = useSignPageHelpers(operations, mode);
  const { amount: mutezAmount } = operations.operations[0] as Unstake;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <SignPageHeader
              {...props}
              network={network}
              operationsType={operations.type}
              signer={operations.signer}
            />
            <Dialog.Body>
              <AddressField address={operations.sender.address} label="From" />

              <div className="my-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <FormLabel className="mbs-4">Stake amount</FormLabel>
              <TezTile mutezAmount={stakedBalance} />

              <FormLabel className="mbs-4">Amount to Unstake</FormLabel>
              <TezTile mutezAmount={mutezAmount} />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
              <SignButton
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
