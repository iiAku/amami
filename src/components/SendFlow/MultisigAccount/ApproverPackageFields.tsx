import { Input } from "@amami/components";

import { useFormContext } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { FormErrorMessage } from "../../FormErrorMessage";

export const ApproverPackageFields = ({
  index,
  proofError,
  publicKeyError,
}: {
  index: number;
  proofError?: string;
  publicKeyError?: string;
}) => {
  const { register, clearErrors } = useFormContext<FormValues>();

  return (
    <div className="mbs-2 flex flex-col gap-2">
      <p className="text-xs text-gray-400">Participant package for external signer</p>
      <div className="flex gap-2">
        <Input
          aria-label="Public key"
          data-testid={`signer-public-key-${index}`}
          placeholder="BLpk..."
          size="sm"
          {...register(`signers.${index}.publicKey`, {
            onChange: () => clearErrors(`signers.${index}.publicKey`),
          })}
        />
        <Input
          aria-label="Proof of possession"
          data-testid={`signer-proof-${index}`}
          placeholder="BLsig..."
          size="sm"
          {...register(`signers.${index}.proof`, {
            onChange: () => clearErrors(`signers.${index}.proof`),
          })}
        />
      </div>
      {publicKeyError && (
        <FormErrorMessage data-testid={`signer-${index}-public-key-error`}>
          {publicKeyError}
        </FormErrorMessage>
      )}
      {proofError && (
        <FormErrorMessage data-testid={`signer-${index}-proof-error`}>
          {proofError}
        </FormErrorMessage>
      )}
    </div>
  );
};
