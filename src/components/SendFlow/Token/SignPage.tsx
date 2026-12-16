import { type FA12TokenBalance, type FA2TokenBalance, type TokenTransfer, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TokenTile } from "../../AssetTiles/TokenTile";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignOperationButton } from "../SignOperationButton";
import { SignPageFee } from "../SignPageFee";
import { TransactionAddresses } from "../TransactionAddresses";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps<{ token: FA12TokenBalance | FA2TokenBalance }>) => {
  const {
    mode,
    operations: initialOperations,
    data: { token },
  } = props;
  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign, onCreateNativeRequest } =
    useSignPageHelpers(initialOperations, mode);

  const { amount, recipient } = operations.operations[0] as TokenTransfer;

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
              <TokenTile amount={amount} compact={true} token={token} />

              <div className="mbs-1 flex items-center justify-end px-1">
                <div className="flex">
                  <SignPageFee fee={fee} />
                </div>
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
