import {
  type NativeMultisigAccount,
  type NativeMultisigPendingOperation,
  type NativeMultisigSignatureShare,
} from "@amami/core";
import { isValidBlsSignature, verifyBlsOperationSignature } from "@amami/tezos";
import { CustomError } from "@amami/utils";

export const parseImportedSignatureShare = (
  raw: string,
  account: NativeMultisigAccount,
  proposal: NativeMultisigPendingOperation
): NativeMultisigSignatureShare => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new CustomError("Paste a valid signature share JSON");
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as any).participant !== "string" ||
    typeof (parsed as any).signature !== "string"
  ) {
    throw new CustomError("Signature share must contain participant and signature");
  }
  const { participant, signature } = parsed as NativeMultisigSignatureShare;
  if (!isValidBlsSignature(signature)) {
    throw new CustomError("The signature share is not a valid BLS signature");
  }
  const signer = account.signers.find(signer => signer.pkh === participant);
  if (!signer) {
    throw new CustomError("The signature belongs to an unknown participant");
  }
  if (
    !verifyBlsOperationSignature(
      proposal.watermarkedBytes,
      signer.publicKey,
      signature
    )
  ) {
    throw new CustomError("The signature share is not valid for this signing request");
  }
  return { participant, signature };
};
