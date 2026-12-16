import {
  BeaconMessageType,
  type SignPayloadRequestOutput,
  type SignPayloadResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { Dialog, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount, decodeBeaconPayload } from "@amami/core";
import { WalletClient } from "@amami/state";

import { type TezosToolkit } from "@taquito/taquito";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { DocumentIcon } from "../../assets/icons";
import { ModalHeader } from "../../components/ModalHeader";
import { SignButton } from "../../components/SendFlow/SignButton";
import { BeaconPayloadPreview } from "./BeaconPayloadPreview";
import { DappInfoCard } from "./DappInfoCard";

export const SignPayloadRequestModal = ({
  request,
  signer,
}: {
  request: SignPayloadRequestOutput;
  signer: ImplicitAccount;
}) => {
  const { goBack } = useDynamicModalActions();
  const toast = useToast();
  const form = useForm();

  const { result: parsedPayload, error: parsingError } = decodeBeaconPayload(
    request.payload,
    request.signingType
  );

  const sign = async (tezosToolkit: TezosToolkit) => {
    const result = await tezosToolkit.signer.sign(request.payload);

    const response: SignPayloadResponseInput = {
      type: BeaconMessageType.SignPayloadResponse,
      id: request.id,
      signingType: request.signingType,
      signature: result.prefixSig,
    };

    await WalletClient.respond(response);

    toast({
      description: "Successfully submitted octez.connect operation",
      status: "success",
    });
    goBack();
  };

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100dvh-2rem)]">
          <Dialog.CloseTrigger aria-label="Close" />
          <ModalHeader
            className="mbe-6 shrink-0"
            icon={<DocumentIcon aria-hidden="true" className="block-6 inline-6" />}
            subtitle="Review what this app wants you to sign."
            title="Signature request"
          />

          <Dialog.Body className="flex-1 overflow-y-auto pe-2 min-block-0">
            <DappInfoCard icon={request.appMetadata.icon} name={request.appMetadata.name} />
            <div className="mbs-6">
              <BeaconPayloadPreview
                parsedPayload={parsedPayload}
                parsingError={!!parsingError}
                payload={request.payload}
              />
            </div>
          </Dialog.Body>

          <Dialog.Footer className="shrink-0 pbs-4!">
            <SignButton
              isDisabled={!!parsingError}
              onSubmit={sign}
              signer={signer}
              text="Sign"
            />
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
