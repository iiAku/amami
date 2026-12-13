import { FormLabel } from "../../FormLabel";
import { multisigsActions, useAppDispatch, useAsyncActionHandler } from "@amami/state";
import { parsePkh } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { Dialog, Field, useDynamicModalActions } from "@amami/components";

import { type TezosToolkit } from "@taquito/taquito";
import { FormProvider } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { AddressTile } from "../../AddressTile/AddressTile";
import { AdvancedSettingsAccordion } from "../../AdvancedSettingsAccordion";
import { SignButton } from "../SignButton";
import { SignPageFee } from "../SignPageFee";
import { SignPageHeader } from "../SignPageHeader";
import { SuccessStep } from "../SuccessStep";
import { type SignPageProps, useSignPageHelpers } from "../utils";

export const SignTransactionFormPage = (props: SignPageProps<FormValues>) => {
  const dispatch = useAppDispatch();
  const { openWith } = useDynamicModalActions();

  const { isLoading: contractNameObtainingIsLoading, handleAsyncAction } = useAsyncActionHandler();

  const {
    mode,
    operations: initialOperations,
    data: { threshold, signers, name },
  } = props;

  const {
    fee,
    operations,
    network,
    estimationFailed,
    isLoading: contractCreationIsLoading,
    form,
    reEstimate,
    signer,
    onSign: originateContract,
  } = useSignPageHelpers(initialOperations, mode);

  const isLoading = contractNameObtainingIsLoading || contractCreationIsLoading;
  /**
   * To save the multisig account name we need to know the contract address
   * We don't know it until after we successfully originated the contract
   * Once we obtained it we can save the mapping between
   * the contract address and its chosen label
   */
  const onSign = (tezosToolkit: TezosToolkit) =>
    handleAsyncAction(async () => {
      const operation = await originateContract(tezosToolkit);

      if (!operation) {
        /**
         * In case the operation was successfully originated, but we couldn't
         * fetch the contract address, we won't assign the provided label and
         * the contract will appear with a default label
         */
        throw new CustomError("An error occurred during contract origination");
      }

      const pkh = (await operation.getOriginatedContractAddresses())[0];

      dispatch(multisigsActions.addMultisigLabel({ pkh, label: name }));

      return openWith(<SuccessStep hash={operation.opHash} network={network} />);
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <form className="flex flex-1 flex-col min-block-0">
            <div className="shrink-0">
              <SignPageHeader
                {...props}
                description="Please review the details and then continue to submit contract."
                network={network}
                operationsType={operations.type}
                signer={signer}
                title="Review & Submit"
              />
            </div>
            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              <p
                className="mbe-6 rounded-md bg-gray-800 p-3.5 text-gray-50"
                data-testid="contract-name"
              >
                {name}
              </p>

              <AdvancedSettingsAccordion />

              <FormLabel className="mbs-6">Approvers</FormLabel>
              <div className="mbe-3 flex flex-col gap-3" data-testid="approvers">
                {signers.map(signer => (
                  <AddressTile
                    key={signer.val}
                    address={parsePkh(signer.val)}
                    data-testid={`approver-${signer.val}`}
                  />
                ))}
              </div>
              <div className="flex justify-end">
                <Threshold signersAmount={signers.length} threshold={threshold} />
              </div>

              <div>
                <Field.Root className="mbs-6 mbe-3">
                  <OwnedImplicitAccountsAutocomplete
                    allowUnknown={false}
                    inputName="signer"
                    isLoading={isLoading}
                    keepValid
                    label="Creation Fee Payer"
                    onUpdate={reEstimate}
                    suggestionsPlacement="top"
                  />
                </Field.Root>
                <div className="flex justify-end">
                  <SignPageFee fee={fee} />
                </div>
              </div>
            </Dialog.Body>

            <Dialog.Footer className="shrink-0">
              <SignButton
                isDisabled={estimationFailed}
                isLoading={isLoading}
                network={network}
                onSubmit={onSign}
                signer={signer}
                text="Submit Contract"
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const Threshold = ({ threshold, signersAmount }: { threshold: number; signersAmount: number }) => (
  <div className="flex items-center" data-testid="threshold">
    <h2 className="me-1 text-sm font-semibold text-gray-450">No. of approvals:</h2>
    <p className="text-sm text-gray-400">{`${threshold} out of ${signersAmount}`}</p>
  </div>
);
