import { type FA2Transfer, type NFTBalance } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SendNFTRecapTile } from "../SendNFTRecapTile";
import { SignButton } from "../SignButton";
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

  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign } =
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
              signer={operations.signer}
            />
            <Dialog.Body>
              <SendNFTRecapTile nft={nft} />

              <div className="my-2 flex items-center justify-between px-1">
                <div className="flex items-center">
                  <h2 className="me-1 text-sm font-semibold text-gray-450">Owned:</h2>
                  <p className="text-sm text-gray-400" data-testid="nft-owned">
                    {nft.balance}
                  </p>
                </div>

                <SignPageFee fee={fee} />
              </div>

              <div className="mbs-1 text-sm text-gray-400">
                <span className="font-semibold">Quantity: </span>
                {(operations.operations[0] as FA2Transfer).amount} out of {nft.balance}
              </div>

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
              <SignButton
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
