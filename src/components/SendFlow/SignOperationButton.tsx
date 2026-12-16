import { type EstimatedAccountOperations, type ImplicitAccount } from "@amami/core";
import { type Network } from "@amami/tezos";
import { Button } from "@amami/components";
import { type BatchWalletOperation } from "@taquito/taquito/dist/types/wallet/batch-operation";
import { type TezosToolkit } from "@taquito/taquito";

import { SignButton } from "./SignButton";

export const SignOperationButton = ({
  operations,
  signer,
  onSubmit,
  onCreateNativeRequest,
  isLoading,
  isDisabled,
  text,
  network,
}: {
  operations: EstimatedAccountOperations;
  signer?: ImplicitAccount;
  onSubmit: (tezosToolkit: TezosToolkit) => Promise<BatchWalletOperation | void>;
  onCreateNativeRequest?: () => Promise<void>;
  isLoading?: boolean;
  isDisabled?: boolean;
  text?: string;
  network?: Network;
}) => {
  if (operations.type === "native_multisig") {
    const label =
      operations.operations.length > 1
        ? "Create batch signing request"
        : "Create signing request";
    return (
      <Button
        className="inline-full"
        disabled={isDisabled || !onCreateNativeRequest}
        loading={isLoading}
        onClick={() => void onCreateNativeRequest?.()}
        size="lg"
        type="button"
      >
        {label}
      </Button>
    );
  }

  if (!signer) {
    return null;
  }

  return (
    <SignButton
      isDisabled={isDisabled}
      isLoading={isLoading}
      network={network}
      onSubmit={onSubmit}
      signer={signer}
      text={text}
    />
  );
};
