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
          <Dialog.Header className="mbe-5 shrink-0 text-center">
            <h2 className="text-2xl font-semibold">Signature request</h2>
            <p className="mbs-2 text-sm text-gray-400">
              Review what this app wants you to sign.
            </p>
          </Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />

          <Dialog.Body className="flex-1 overflow-y-auto min-block-0">
            <DappInfoCard icon={request.appMetadata.icon} name={request.appMetadata.name} />
            <div className="mbs-6">
              <BeaconPayloadPreview
                parsedPayload={parsedPayload}
                parsingError={!!parsingError}
                payload={request.payload}
              />
            </div>
          </Dialog.Body>

          <Dialog.Footer className="shrink-0 p-[16px_0_0_0]">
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
