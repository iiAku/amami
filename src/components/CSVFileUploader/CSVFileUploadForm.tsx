import { FormLabel } from "../FormLabel";
import { Button, Dialog, Field, useDynamicModalContext } from "@amami/components";
import { type Operation, makeAccountOperations } from "@amami/core";
import {
  estimateAndUpdateBatch,
  useAppDispatch,
  useAsyncActionHandler,
  useGetBestSignerForAccount,
  useGetOwnedAccount,
  useGetToken,
  useSelectedNetwork,
} from "@amami/state";
import { type RawPkh } from "@amami/tezos";
import { CustomError } from "@amami/utils";

import Papa, { type ParseResult } from "papaparse";
import { FormProvider, useForm } from "react-hook-form";

import { parseOperation } from "./utils";
import { OwnedAccountsAutocomplete } from "../AddressAutocomplete";
import { FileInput } from "../FileInput";
import { FormErrorMessage } from "../FormErrorMessage";
import { useToast } from "../../hooks/useToast";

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
  const getSigner = useGetBestSignerForAccount();
  const { onClose } = useDynamicModalContext();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const form = useForm<FormFields>({
    mode: "onTouched",
  });
  const {
    handleSubmit,
    formState: { isValid, errors },
  } = form;

  const onSubmit = async ({ file, sender }: FormFields) =>
    handleAsyncAction(async () => {
      const senderAccount = getAccount(sender);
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
            <Dialog.Header className="mbe-2.5 text-center">Load CSV file</Dialog.Header>
            <p className="text-center text-sm text-gray-400">
              Select an account and then upload the CSV file.
            </p>
            <Dialog.Body>
              <Field.Root className="py-5" invalid={!!errors.sender}>
                <OwnedAccountsAutocomplete allowUnknown={false} inputName="sender" label="From" />
                {errors.sender && <FormErrorMessage>{errors.sender.message}</FormErrorMessage>}
              </Field.Root>

              <Field.Root className="pbs-5" invalid={!!errors.file}>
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
            </Dialog.Body>

            <Dialog.Footer>
              <div className="inline-full">
                <Button
                  className="mbe-2 inline-full"
                  disabled={!isValid}
                  loading={isLoading}
                  size="lg"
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
