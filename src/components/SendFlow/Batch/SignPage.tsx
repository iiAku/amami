import { type EstimatedAccountOperations } from "@amami/core";
import { Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { BatchModalBody } from "../BatchModalBody";
import { OperationSignerSelector } from "../OperationSignerSelector";
import { SignOperationButton } from "../SignOperationButton";
import { headerText } from "../SignPageHeader";
import { useSignPageHelpers } from "../utils";

export const SignPage = ({
  initialOperations,
}: {
  initialOperations: EstimatedAccountOperations;
}) => {
  const { operations, network, estimationFailed, isLoading, signer, form, reEstimate, onSign, onCreateNativeRequest } =
    useSignPageHelpers(initialOperations, "batch");
  const title = headerText(operations.type, "batch");

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100dvh-2rem)]">
          <form className="flex flex-1 flex-col min-block-0">
            <BatchModalBody
              operation={operations}
              title={title}
              transactionCount={operations.operations.length}
              displayOperations={operations.operations}
            />

            <OperationSignerSelector
              isLoading={isLoading}
              operationType={operations.type}
              reEstimate={reEstimate}
              sender={operations.sender}
            />

            <Dialog.Footer className="shrink-0">
              <SignOperationButton
                onCreateNativeRequest={onCreateNativeRequest}
                operations={operations}
                isDisabled={estimationFailed}
                isLoading={isLoading}
                network={network}
                onSubmit={onSign}
                signer={signer}
                text={title}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
