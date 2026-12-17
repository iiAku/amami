import {
  type NativeMultisigAccount,
  type NativeMultisigParticipant,
} from "@amami/core";
import { type ImplicitAddress } from "@amami/tezos";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useMultisigAccounts,
  useSelectedNetwork,
} from "@amami/state";
import { Button, Dialog, useDynamicModalActions } from "@amami/components";
import { CustomError } from "@amami/utils";

import { AddressField } from "../AddressField";
import { PublicInfoRow } from "../../PublicInfoRow";
import { FormLabel } from "../../FormLabel";
import { MultisigApproversList } from "./MultisigApproversList";
import { MultisigThreshold } from "./MultisigThreshold";
import { SignPageHeader } from "../SignPageHeader";
import { useToast } from "../../../hooks/useToast";

export const NATIVE_MULTISIG_ALREADY_EXISTS =
  "A multisig account with this address already exists.";

export const NativeMultisigReviewFormPage = ({
  name,
  signers,
  aggregated,
  goBack,
}: {
  name: string;
  signers: NativeMultisigParticipant[];
  aggregated: { address: ImplicitAddress; publicKey: string };
  goBack: () => void;
}) => {
  const dispatch = useAppDispatch();
  const network = useSelectedNetwork();
  const { close } = useDynamicModalActions();
  const toast = useToast();
  const multisigAccounts = useMultisigAccounts();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const onCreate = () =>
    handleAsyncAction(() => {
      if (
        multisigAccounts.some(
          multisig => multisig.address.pkh === aggregated.address.pkh
        )
      ) {
        throw new CustomError(NATIVE_MULTISIG_ALREADY_EXISTS);
      }
      const account: NativeMultisigAccount = {
      type: "multisig",
      kind: "native",
      scheme: "n-of-n",
      label: name,
      address: aggregated.address,
      threshold: signers.length,
      signers,
      publicKey: aggregated.publicKey,
    };
      dispatch(multisigsActions.addNativeMultisig(account));
      toast({
        description: "Native multisig account created. Fund it and collect its reveal proof.",
        status: "success",
      });
      close();
      return Promise.resolve();
    });

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <form
          className="flex flex-1 flex-col min-block-0"
          onSubmit={event => {
            event.preventDefault();
            void onCreate();
          }}
        >
          <div className="shrink-0">
            <SignPageHeader
              description="Review the details and create the native multisig account."
              goBack={goBack}
              mode="single"
              network={network}
              operationsType="native_multisig"
              title="Review & Create"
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

            <AddressField address={aggregated.address} label="Multisig Address (tz4)" />

            <PublicInfoRow
              className="mbs-4"
              copyLabel="Copy public key"
              label="Public Key"
              testId="multisig-public-key"
              value={aggregated.publicKey}
            />

            <div className="mbs-6">
              <FormLabel size="sm">Approvers</FormLabel>
              <MultisigApproversList addresses={signers.map(signer => signer.pkh)} />
              <div className="flex justify-end">
                <MultisigThreshold
                  label="Signatures required:"
                  signersAmount={signers.length}
                  threshold={signers.length}
                />
              </div>
            </div>
          </Dialog.Body>
          <Dialog.Footer className="shrink-0">
            <Button
              className="inline-full"
              disabled={isLoading}
              loading={isLoading}
              size="lg"
              type="submit"
            >
              Create Native Multisig
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
