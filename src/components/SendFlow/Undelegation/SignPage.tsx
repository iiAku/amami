import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { AddressField } from "../AddressField";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignOperationButton } from "../SignOperationButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader, headerText } from "../SignPageHeader";
import { getOperationSigner } from "@amami/core";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignPage = (props: SignPageProps) => {
  const { mode, operations: initialOperations } = props;

  const { fee, operations, network, estimationFailed, isLoading, form, signer, reEstimate, onSign, onCreateNativeRequest } =
    useSignPageHelpers(initialOperations, mode);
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
              <AddressField address={operations.sender.address} label="From" />

              {operations.type === "proposal" && (
                <div className="mbs-4">
                  <AddressField address={operations.signer.address} label="Signer" />
                </div>
              )}

              <div className="my-3 flex items-center justify-end">
                <SignPageFee fee={fee} />
              </div>

              <OperationSignerSelector
                isLoading={isLoading}
                operationType={operations.type}
                reEstimate={reEstimate}
                sender={operations.sender}
              />

              <AdvancedSettingsAccordion />
            </Dialog.Body>
            <Dialog.Footer>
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
