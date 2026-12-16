import { type ContractCall, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressField } from "../AddressField";
import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
import { JsonAccordion } from "../JsonAccordion";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const ContractCallSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const {
    amount: mutezAmount,
    contract,
    entrypoint,
    args,
  } = operation.operations[0] as ContractCall;
  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100dvh-2rem)]">
          <form className="flex flex-1 flex-col min-block-0">
            <div className="shrink-0">
              <Header message={message} mode="single" operation={operation} />
            </div>
            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              <div className="flex flex-col gap-5">
                <div className="
                  flex items-center justify-between gap-3 rounded-lg
                  bg-gray-800/60 px-3.5 py-3
                ">
                  <TezTile compact={true} mutezAmount={mutezAmount} />
                  <SignPageFee fee={fee} />
                </div>

                <div className="flex flex-col gap-3">
                  <AddressField address={operation.sender.address} label="From" />
                  <AddressField address={contract} hideBalance label="To" />
                </div>

                <JsonAccordion
                  label="Contract Call Parameter"
                  value={{ entrypoint, values: args }}
                />

                <AdvancedSettingsAccordion />
              </div>
            </Dialog.Body>
            <Dialog.Footer className="shrink-0 pbs-4">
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
