import { Field, Input } from "@amami/components";

import { useFormContext } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FormLabel } from "../../FormLabel";

export const ContractThresholdField = ({ signersCount }: { signersCount: number }) => {
  const {
    formState: { errors },
    register,
  } = useFormContext<FormValues>();

  return (
    <Field.Root className="mbs-6" invalid={!!errors.threshold}>
      <div className="flex items-center gap-2">
        <FormLabel className="mbe-0! inline!" htmlFor="threshold-input" size="sm">
          Min No. of approvals:
        </FormLabel>
        <Input
          className="
            field-sizing-content text-center inline-auto! min-inline-12
          "
          data-testid="threshold-input"
          id="threshold-input"
          size="sm"
          step={1}
          type="number"
          {...register("threshold", {
            valueAsNumber: true,
            required: "No. of approvals is required",
            max: {
              value: signersCount,
              message: `Max no. of approvals is ${signersCount}`,
            },
            min: {
              value: 1,
              message: "Min no. of approvals is 1",
            },
          })}
        />
        <p className="text-xs text-gray-450" data-testid="max-signers">
          out of {signersCount}
        </p>
      </div>
      {errors.threshold && (
        <FormErrorMessage data-testid="threshold-error">
          {errors.threshold.message}
        </FormErrorMessage>
      )}
    </Field.Root>
  );
};
