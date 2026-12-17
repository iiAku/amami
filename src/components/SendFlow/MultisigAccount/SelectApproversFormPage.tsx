import { Button, Dialog } from "@amami/components";

import { FormProvider } from "react-hook-form";

import { ApproverInput } from "./ApproverInput";
import { ContractThresholdField } from "./ContractThresholdField";
import { MultisigThreshold } from "./MultisigThreshold";
import {
  type SelectApproversFormPageProps,
  useSelectApproversForm,
} from "./useSelectApproversForm";
import { KeyIcon } from "../../../assets/icons";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { ModalBackButton } from "../../ModalBackButton";
import { FlowPageHeading, HeaderWrapper } from "../FormPageHeader";

export const SelectApproversFormPage = (props: SelectApproversFormPageProps) => {
  const {
    form,
    isNative,
    signersArray,
    signPageExtraData,
    duplicateSignerIndices,
    signersCount,
    ownedTz4Pkhs,
    isLoading,
    onSubmit,
    addSigner,
    removeSigner,
  } = useSelectApproversForm(props, SelectApproversFormPage);
  const {
    formState: { isValid },
  } = form;
  const minSigners = isNative ? 2 : 1;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <form className="flex flex-1 flex-col min-block-0" onSubmit={onSubmit}>
            <HeaderWrapper compact>
              <ModalBackButton onClick={props.goBack} />
              <FlowPageHeading
                icon={<KeyIcon />}
                subTitle={
                  isNative
                    ? "Select the tz4 participants. All of them must sign every operation."
                    : "Select the participants of the contract and choose the minimum number of approvals."
                }
                title="Select Approvers"
              />
              <Dialog.CloseTrigger aria-label="Close" />
            </HeaderWrapper>

            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              {isNative && (
                <div className="mbe-4 flex justify-end">
                  <Tz4LearnMoreLink />
                </div>
              )}
              {signersArray.fields.map((field, index) => (
                <ApproverInput
                  duplicateError={
                    duplicateSignerIndices.has(index) ? "Duplicate approver" : undefined
                  }
                  index={index}
                  isNative={isNative}
                  key={field.id}
                  onRemove={
                    signersCount > minSigners ? () => removeSigner(index) : undefined
                  }
                  ownedTz4Pkhs={ownedTz4Pkhs}
                  signerValue={signPageExtraData.signers[index]?.val}
                />
              ))}
              <Button
                className="block ps-0"
                onClick={addSigner}
                variant="specialCTA"
              >
                + Add Approver
              </Button>

              {isNative ? (
                <div className="mbs-6">
                  <MultisigThreshold
                    label="Signatures required:"
                    signersAmount={signersCount}
                    testId="native-threshold"
                    threshold={signersCount}
                  />
                </div>
              ) : (
                <ContractThresholdField signersCount={signersCount} />
              )}
            </Dialog.Body>
            <Dialog.Footer className="shrink-0">
              <Button
                className="inline-full"
                disabled={
                  !isValid ||
                  duplicateSignerIndices.size > 0 ||
                  (isNative && signersCount < 2)
                }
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
