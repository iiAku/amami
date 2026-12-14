import { FormLabel } from "../../FormLabel";
import { type ContractCall } from "@amami/core";
import { Accordion, Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressField } from "../AddressField";
import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { JsonBlock } from "../../AccountDrawer/JsonBlock";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { SignButton } from "../SignButton";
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

                <div>
                  <FormLabel size="sm">Contract Call Parameter</FormLabel>
                  <Accordion.Root collapsible={true}>
                    <Accordion.Item className="border-be border-gray-700" value="item-0">
                      <Accordion.ItemTrigger className="
                        group px-0 py-3
                        focus-visible:outline-2 focus-visible:outline-green
                      ">
                        <div className="
                          flex-1 text-start font-mono text-xs font-semibold
                          tracking-[0.08em] text-gray-400 uppercase
                          transition-colors
                          group-hover:text-white
                        ">
                          JSON
                        </div>
                        <Accordion.ItemIndicator />
                      </Accordion.ItemTrigger>
                      <Accordion.ItemContent>
                        <Accordion.ItemBody className="pbe-3">
                          <JsonBlock
                            className="
                              border-s-2 border-gray-700 ps-3 text-gray-300
                            "
                            value={{ entrypoint, values: args }}
                          />
                        </Accordion.ItemBody>
                      </Accordion.ItemContent>
                    </Accordion.Item>
                  </Accordion.Root>
                </div>

                <AdvancedSettingsAccordion />
              </div>
            </Dialog.Body>
            <Dialog.Footer className="shrink-0 pbs-4">
              <SignButton
                isLoading={isSigning}
                network={network}
                onSubmit={onSign}
                signer={operation.signer}
                text={headerText(operation.type, "single")}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
