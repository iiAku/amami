import { Button, Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { ApproverInput } from "./ApproverInput";
import { ContractThresholdField } from "./ContractThresholdField";
import {
  type SelectApproversFormPageProps,
  useSelectApproversForm,
} from "./useSelectApproversForm";
import { KeyIcon } from "../../../assets/icons";
import { ModalBackButton } from "../../ModalBackButton";
import { FlowPageHeading, HeaderWrapper } from "../FormPageHeader";

export const SelectApproversFormPage = (props: SelectApproversFormPageProps) => {
  const {
    form,
    signersArray,
    duplicateSignerIndices,
    signersCount,
    isLoading,
    onSubmit,
    addSigner,
    removeSigner,
  } = useSelectApproversForm(props, SelectApproversFormPage);
  const {
    formState: { isValid },
  } = form;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <form className="flex flex-1 flex-col min-block-0" onSubmit={onSubmit}>
            <HeaderWrapper compact>
              <ModalBackButton onClick={props.goBack} />
              <FlowPageHeading
                icon={<KeyIcon />}
                subTitle="Select the participants of the contract and choose the minimum number of approvals."
                title="Select Approvers"
              />
              <Dialog.CloseTrigger aria-label="Close" />
            </HeaderWrapper>

            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              {signersArray.fields.map((field, index) => (
                <ApproverInput
                  duplicateError={
                    duplicateSignerIndices.has(index) ? "Duplicate approver" : undefined
                  }
                  index={index}
                  key={field.id}
                  onRemove={signersCount > 1 ? () => removeSigner(index) : undefined}
                />
              ))}
              <Button className="block ps-0" onClick={addSigner} variant="specialCTA">
                + Add Approver
              </Button>

              <ContractThresholdField signersCount={signersCount} />
            </Dialog.Body>
            <Dialog.Footer className="shrink-0">
              <Button
                className="inline-full"
                disabled={!isValid || duplicateSignerIndices.size > 0}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Review
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
