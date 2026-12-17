import { FormLabel } from "../FormLabel";
/* istanbul ignore file */
import {
  useAsyncActionHandler,
  useRestoreLedger,
  useSelectedNetwork,
} from "@amami/state";
import {
  DefaultNetworks,
  type Network,
  defaultDerivationPathTemplate,
  makeDerivationPath,
  parseImplicitPkh,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { Button, Field, Input } from "@amami/components";

import { RpcClient } from "@taquito/rpc";
import { type Curves } from "@taquito/signer";
import { PrefixV2 } from "@taquito/utils";
import { useForm } from "react-hook-form";

import { ModalContentWrapper } from "./ModalContentWrapper";
import { WalletPlusIcon } from "../../assets/icons";

const getCurveFromPublicKey = (pk: string): Curves => {
  if (pk.startsWith(PrefixV2.Ed25519PublicKey)) {
    return "ed25519";
  }
  if (pk.startsWith(PrefixV2.Secp256k1PublicKey)) {
    return "secp256k1";
  }
  if (pk.startsWith(PrefixV2.P256PublicKey)) {
    return "p256";
  }
  throw new CustomError("Unsupported public key curve");
};

const getPublicKey = async (pkh: string, network: Network) => {
  const networks = [network, ...DefaultNetworks.filter(n => n.name !== network.name)];

  for (const candidate of networks) {
    try {
      const managerKey = await new RpcClient(candidate.rpcUrl).getManagerKey(pkh);
      if (!managerKey) {
        continue;
      }
      return typeof managerKey === "string" ? managerKey : managerKey.key;
    } catch {
      // The account may not exist on this network, try the next one.
    }
  }

  throw new CustomError(
    "Could not find a public key for this account on any network. The account may not be revealed yet."
  );
};

export const FakeAccount = ({ onClose }: { onClose: () => void }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ pkh: string; name: string }>({ mode: "onTouched" });
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();
  const restoreLedger = useRestoreLedger();
  const network = useSelectedNetwork();

  const onSubmit = ({ pkh, name }: { pkh: string; name: string }) =>
    handleAsyncAction(async () => {
      const address = parseImplicitPkh(pkh);
      const pk = await getPublicKey(pkh, network);

      restoreLedger({
        type: "ledger",
        derivationPathTemplate: defaultDerivationPathTemplate,
        derivationPath: makeDerivationPath(defaultDerivationPathTemplate, 0),
        pk,
        address,
        label: name,
        curve: getCurveFromPublicKey(pk),
      });
      onClose();
    });
  return (
    <ModalContentWrapper icon={<WalletPlusIcon />} title="Add a Fake Account">
      <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
        <Field.Root invalid={!!errors.pkh}>
          <FormLabel>Address</FormLabel>
          <Input
            {...register("pkh", { required: true })}
            autoComplete="off"
            placeholder="Please enter the account address"
          />
        </Field.Root>
        <Field.Root className="mbs-3" invalid={!!errors.name}>
          <FormLabel>Name</FormLabel>
          <Input
            {...register("name", { required: true })}
            autoComplete="off"
            placeholder="Please enter the account name"
          />
        </Field.Root>
        <Button className="mbs-3 inline-full" loading={isLoading} size="lg" type="submit">
          Add account
        </Button>
      </form>
    </ModalContentWrapper>
  );
};
