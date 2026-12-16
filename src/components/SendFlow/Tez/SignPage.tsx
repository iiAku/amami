import { type TezTransfer, getOperationSigner } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { TezTile } from "../../AssetTiles/TezTile";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignOperationButton } from "../SignOperationButton";
import { SignPageFee } from "../SignPageFee";
import { TransactionAddresses } from "../TransactionAddresses";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps) => {
  const { mode, operations: initialOperations } = props;
  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign, onCreateNativeRequest } =
    useSignPageHelpers(initialOperations, mode);

  const { amount: mutezAmount, recipient } = operations.operations[0] as TezTransfer;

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
              <div className="
                flex items-center justify-between gap-3 rounded-sm bg-gray-800
                px-3 py-2.5
              ">
                <TezTile compact={true} mutezAmount={mutezAmount} />
                <SignPageFee fee={fee} />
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
