import { Field, IconButton } from "@amami/components";
import { type RawPkh, isValidImplicitPkh } from "@amami/tezos";

import { type FieldErrors, useFormContext } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { TrashIcon } from "../../../assets/icons";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";

const getOrdinalLabel = (index: number) => {
  const number = index + 1;
  const lastTwo = number % 100;
  const lastDigit = number % 10;
  const suffix =
    lastTwo >= 11 && lastTwo <= 13
      ? "th"
      : lastDigit === 1
        ? "st"
        : lastDigit === 2
          ? "nd"
          : lastDigit === 3
            ? "rd"
            : "th";
  return `${index === 0 ? "Select " : ""}${number}${suffix} approver`;
};

const getSignerValueError = (
  errors: FieldErrors<FormValues>,
  index: number
): string | undefined =>
  (errors.signers?.[index]?.val as { message?: string } | undefined)?.message;

export const ApproverInput = ({
  duplicateError,
  index,
  onRemove,
}: {
  duplicateError?: string;
  index: number;
  onRemove?: () => void;
}) => {
  const {
    formState: { errors },
  } = useFormContext<FormValues>();
  const errorMessage = duplicateError ?? getSignerValueError(errors, index);

  return (
    <Field.Root
      className="mbe-4"
      data-testid={`signer-input-${index}`}
      invalid={!!errorMessage}
    >
      <div className="flex items-end gap-3">
        <div className="flex-1 min-inline-0">
          <OwnedImplicitAccountsAutocomplete
            allowUnknown
            inputName={`signers.${index}.val` as `signers.${number}.val`}
            label={getOrdinalLabel(index)}
            labelSize="sm"
            suggestionsPlacement="auto"
            style={{ width: "100%" }}
            validate={(signer: RawPkh) =>
              isValidImplicitPkh(signer) ? undefined : "Signer must be valid TZ address"
            }
          />
        </div>
        {onRemove && (
          <IconButton
            aria-label="Remove"
            className="mbs-6 shrink-0 block-12 inline-6"
            data-testid={`remove-signer-${index}`}
            onClick={onRemove}
            variant="unstyled"
          >
            <TrashIcon className="stroke-gray-300 block-6 inline-6" />
          </IconButton>
        )}
      </div>
      {errorMessage && (
        <FormErrorMessage data-testid={`signer-${index}-error`}>
          {errorMessage}
        </FormErrorMessage>
      )}
    </Field.Root>
  );
};
