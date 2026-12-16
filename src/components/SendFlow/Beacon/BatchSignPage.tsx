import { getOperationSigner } from "@amami/core";
import { FormLabel } from "../../FormLabel";
import { Accordion, Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { type BeaconSignPageProps } from "./BeaconSignPageProps";
import { Header } from "./Header";
import { useSignWithBeacon } from "./useSignWithBeacon";
import { JsValueWrap } from "../../AccountDrawer/JsValueWrap";
import { AddressTile } from "../../AddressTile/AddressTile";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { headerText } from "../SignPageHeader";

export const BatchSignPage = ({ operation, message }: BeaconSignPageProps) => {
  const { isSigning, onSign, network, fee, form } = useSignWithBeacon(operation, message);
  const signer = getOperationSigner(operation)!;
  const transactionCount = operation.operations.length;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100dvh-2rem)]">
          <form className="flex flex-1 flex-col min-block-0">
            <div className="shrink-0">
              <Header message={message} mode="batch" operation={operation} />
            </div>

            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              <Accordion.Root collapsible>
                <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
                  <Accordion.ItemTrigger className="px-3.75">
                    <h2 className="
                      flex-1 py-1.5 text-start text-sm font-semibold
                    ">Operations</h2>
                    <Accordion.ItemIndicator />
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent>
                    <Accordion.ItemBody className="px-3.75 pbe-3.75">
                      <JsValueWrap
                        className="overflow-y-auto max-block-50"
                        value={message.operationDetails}
                      />
                    </Accordion.ItemBody>
                  </Accordion.ItemContent>
                </Accordion.Item>
              </Accordion.Root>

              <FormLabel className="mbs-4">From</FormLabel>
              <AddressTile address={signer.address} />
              <div className="my-3 flex items-center justify-between px-1">
                <div className="flex">
                  <p className="me-1 text-sm text-gray-450">Transactions:</p>
                  <p className="text-sm text-gray-400" data-testid="transaction-length">
                    {transactionCount}
                  </p>
                </div>
                <SignPageFee fee={fee} />
              </div>
            </Dialog.Body>

            <Dialog.Footer className="shrink-0 pbs-4">
              <SignButton
                isLoading={isSigning}
                network={network}
                onSubmit={onSign}
                signer={signer}
                text={headerText(operation.type, "batch")}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
