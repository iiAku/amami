import { FormLabel } from "../FormLabel";
import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import { type Operation, makeAccountOperations } from "@amami/core";
import {
  estimateAndUpdateBatch,
  useAppDispatch,
  useAsyncActionHandler,
  useGetBestSignerForAccount,
  useGetOwnedAccount,
  useGetOwnedAccountSafe,
  useGetToken,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import Papa, { type ParseResult } from "papaparse";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import {
  NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT,
  useNativeMultisigNeedsProof,
  useNativeMultisigRevealGuard,
} from "../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { parseOperation } from "./utils";
import { OwnedAccountsAutocomplete } from "../AddressAutocomplete";
import { FileInput } from "../FileInput";
import { FormErrorMessage } from "../FormErrorMessage";
import { ModalHeader } from "../ModalHeader";
import { useToast } from "../../hooks/useToast";
import { FileArrowDownIcon } from "../../assets/icons";

type FormFields = {
  sender: RawPkh;
  file: FileList;
};

export const CSVFileUploadForm = () => {
  const network = useSelectedNetwork();
  const toast = useToast();
  const getToken = useGetToken();
  const dispatch = useAppDispatch();
  const getAccount = useGetOwnedAccount();
  const getOwnedAccount = useGetOwnedAccountSafe();
  const getSigner = useGetBestSignerForAccount();
  const { onClose } = useDynamicModalContext();
  const { canOperate } = useNativeMultisigRevealGuard();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const form = useForm<FormFields>({
    mode: "onTouched",
  });
  const {
    handleSubmit,
    formState: { isValid, errors },
  } = form;
  const senderPkh = useWatch({ control: form.control, name: "sender" });
  const nativeNeedsProof = useNativeMultisigNeedsProof(
    senderPkh ? getOwnedAccount(senderPkh) : undefined
  );

  const onSubmit = async ({ file, sender }: FormFields) =>
    handleAsyncAction(async () => {
      const senderAccount = getAccount(sender);
      if (!(await canOperate(senderAccount))) {
        return;
      }
      const rows = await new Promise<ParseResult<string[]>>(resolve => {
        Papa.parse(file[0], { skipEmptyLines: true, complete: resolve });
      });
      if (rows.errors.length > 0) {
        throw new CustomError(
          "Error loading csv file: " + rows.errors.map(e => e.message).join(", ")
        );
      }

      const operations: Operation[] = [];
      for (let i = 0; i < rows.data.length; i++) {
        const row = rows.data[i];
        try {
          operations.push(parseOperation(senderAccount.address, row, getToken));
        } catch (error: any) {
          throw new CustomError(`Error at row #${i + 1}: ${error?.message}`);
        }
      }

      await dispatch(
        estimateAndUpdateBatch(
          makeAccountOperations(senderAccount, getSigner(senderAccount), operations),
          network
        )
      );

      toast({ description: "CSV added to batch!", status: "success" });
      onClose();
    });

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Dialog.CloseTrigger aria-label="Close" />
            <ModalHeader
              className="mbe-6"
              icon={<FileArrowDownIcon aria-hidden="true" className="block-6 inline-6" />}
              subtitle="Select an account and then upload the CSV file."
              title="Load CSV file"
            />
            <Dialog.Body>
              <Field.Root invalid={!!errors.sender}>
                <OwnedAccountsAutocomplete allowUnknown={false} inputName="sender" label="From" />
                {errors.sender && <FormErrorMessage>{errors.sender.message}</FormErrorMessage>}
              </Field.Root>

              <Field.Root className="mbs-4" invalid={!!errors.file}>
                <FormLabel>Select CSV</FormLabel>
                <div className="flex">
                  <FileInput
                    {...form.register("file", { required: "File is required" })}
                    accept=".csv"
                    type="file"
                  />
                </div>
                {errors.file && (
                  <FormErrorMessage className="mbs-0">{errors.file.message}</FormErrorMessage>
                )}
              </Field.Root>
              {nativeNeedsProof && (
                <p
                  className="mbs-4 text-xs text-orange-light"
                  data-testid="native-multisig-csv-blocked-hint"
                >
                  {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
                </p>
              )}
            </Dialog.Body>

            <Dialog.Footer>
              <div className="inline-full">
                <Button
                  className="inline-full"
                  disabled={!isValid || nativeNeedsProof}
                  loading={isLoading}
                  size="lg"
                  title={
                    nativeNeedsProof ? NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT : undefined
                  }
                  type="submit"
                >
                  Upload
                </Button>
              </div>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
