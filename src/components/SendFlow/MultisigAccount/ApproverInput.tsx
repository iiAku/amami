import { Field, IconButton } from "@amami/components";
import { type RawPkh, isValidImplicitPkh, isValidTz4Pkh } from "@amami/tezos";

import { type FieldErrors, useFormContext } from "react-hook-form";

import { ApproverPackageFields } from "./ApproverPackageFields";
import { type FormValues } from "./FormValues";
import { TrashIcon } from "../../../assets/icons";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";

const getSignerFieldError = (
  errors: FieldErrors<FormValues>,
  index: number,
  field: "publicKey" | "proof"
): string | undefined => {
  const signerErrors = errors.signers?.[index] as
    | Partial<Record<"publicKey" | "proof", { message?: string }>>
    | undefined;
  return signerErrors?.[field]?.message;
};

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

export const ApproverInput = ({
  duplicateError,
  index,
  isNative,
  onRemove,
  ownedTz4Pkhs,
  signerValue,
}: {
  duplicateError?: string;
  index: number;
  isNative: boolean;
  onRemove?: () => void;
  ownedTz4Pkhs: Set<RawPkh>;
  signerValue?: string;
}) => {
  const {
    formState: { errors },
  } = useFormContext<FormValues>();
  const fieldError = errors.signers?.[index]?.val?.message;
  const errorMessage = duplicateError ?? fieldError;
  const showNativeFields =
    isNative &&
    !!signerValue &&
    isValidTz4Pkh(signerValue) &&
    !ownedTz4Pkhs.has(signerValue);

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
            inputName={`signers.${index}.val` as const}
            label={getOrdinalLabel(index)}
            labelSize="sm"
            suggestionsPlacement="auto"
            style={{ width: "100%" }}
            validate={signer => {
              if (isNative) {
                return isValidTz4Pkh(signer) ? undefined : "Signer must be a valid TZ4 address";
              }
              return isValidImplicitPkh(signer) ? undefined : "Signer must be valid TZ address";
            }}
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
      {showNativeFields && (
        <ApproverPackageFields
          index={index}
          proofError={getSignerFieldError(errors, index, "proof")}
          publicKeyError={getSignerFieldError(errors, index, "publicKey")}
        />
      )}
    </Field.Root>
  );
};
