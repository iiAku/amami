import { type FA2Transfer, type NFTBalance, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SendNFTRecapTile } from "../SendNFTRecapTile";
import { SignOperationButton } from "../SignOperationButton";
import { SignPageFee } from "../SignPageFee";
import { TransactionAddresses } from "../TransactionAddresses";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps<{ nft: NFTBalance }>) => {
  const {
    mode,
    operations: initialOperations,
    data: { nft },
  } = props;

  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign, onCreateNativeRequest } =
    useSignPageHelpers(initialOperations, mode);

  const { recipient } = operations.operations[0] as FA2Transfer;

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
            />
            <Dialog.Body>
              <SendNFTRecapTile nft={nft} />

              <div className="my-2 flex items-center justify-between px-1 text-xs">
                <div className="flex items-center gap-2">
                  <h2 className="text-gray-450">Owned</h2>
                  <p className="font-mono text-gray-300" data-testid="nft-owned">
                    {nft.balance}
                  </p>
                </div>

                <SignPageFee fee={fee} />
              </div>

              <p className="mbs-1 text-xs text-gray-450">
                Quantity{" "}
                <span className="font-mono text-gray-300">
                  {(operations.operations[0] as FA2Transfer).amount} out of {nft.balance}
                </span>
              </p>

              <TransactionAddresses recipient={recipient} sender={operations.sender.address} />

              <OperationSignerSelector
                isLoading={isLoading}
                operationType={operations.type}
                reEstimate={reEstimate}
                sender={operations.sender}
              />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer className="pbs-4!">
              <SignOperationButton
                onCreateNativeRequest={onCreateNativeRequest}
                operations={operations}
                isDisabled={estimationFailed}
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
