import {
  type ImplicitAccount,
  type NativeMultisigAccount,
  type NativeMultisigInvite,
  type NativeMultisigParticipant,
  type NativeMultisigReady,
  type SecretKeyAccount,
  aggregateNativeMultisigProof,
  createNativeMultisigInvite,
  createNativeMultisigParticipant,
  createNativeMultisigProofFragment,
  createNativeMultisigReady,
  isNativeMultisigAccount,
  nativeMultisigAccountFromInvite,
  parseNativeMultisigInvite,
  parseNativeMultisigParticipant,
  parseNativeMultisigProofFragment,
  parseNativeMultisigReady,
  verifyNativeMultisigProofFragment,
} from "@amami/core";
import {
  type RawPkh,
  aggregateBlsPublicKeys,
  getNetworkChainId,
  proveBlsPossession,
  verifyBlsPossessionProof,
} from "@amami/tezos";
import { useDynamicModalActions } from "@amami/components";
import {
  multisigsActions,
  useAppDispatch,
  useAsyncActionHandler,
  useGetImplicitAccountSafe,
  useGetNextAvailableAccountLabels,
  useGetSecretKey,
  useImplicitAccounts,
  useMultisigAccounts,
  useSelectedNetwork,
  useValidateName,
} from "@amami/state";
import { CustomError } from "@amami/utils";

import { useEffect, useState } from "react";

import { useToast } from "../../../../hooks/useToast";
import { useJsonPacketInput } from "./useJsonPacketInput";
import {
  COORDINATOR_STEPS,
  PARTICIPANT_STEPS,
  getEffectiveNativeMultisigSetup,
  getNativeMultisigSetupStart,
  verifyNativeMultisigDefinitionParticipants,
} from "./nativeMultisigSetup";

export const NATIVE_MULTISIG_ALREADY_EXISTS =
  "A multisig account with this address already exists.";

type SetupRole = "coordinator" | "participant";

type OwnedBlsAccount = SecretKeyAccount & { proof: string };

type SetupPasswordAction =
  | { type: "coordinator-fragment"; multisigPkh: RawPkh; participantPkh: RawPkh }
  | { type: "participant-fragment"; signerPkh: RawPkh };

const getErrorMessage = (error: unknown) =>
  error instanceof CustomError ? error.message : "Something went wrong";

const sameParticipantDefinition = (
  account: NativeMultisigAccount,
  invite: NativeMultisigInvite
) =>
  account.publicKey === invite.publicKey &&
  account.threshold === invite.threshold &&
  account.signers.length === invite.participants.length &&
  invite.participants.every(
    (participant, index) => participant.address === account.signers[index]?.pkh
  );

export const useNativeMultisigSetupWizard = (initialAccount?: NativeMultisigAccount) => {
  const network = useSelectedNetwork();
  const dispatch = useAppDispatch();
  const multisigAccounts = useMultisigAccounts();
  const implicitAccounts = useImplicitAccounts();
  const getImplicitAccount = useGetImplicitAccountSafe();
  const getSecretKey = useGetSecretKey();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const validateName = useValidateName();
  const { close } = useDynamicModalActions();
  const toast = useToast();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();

  const initialStart = initialAccount ? getNativeMultisigSetupStart(initialAccount) : undefined;
  const [role, setRole] = useState<SetupRole | undefined>(initialStart?.role);
  const [step, setStep] = useState(initialStart?.step ?? 0);
  const [accountPkh, setAccountPkh] = useState<RawPkh | undefined>(
    initialAccount?.address.pkh
  );
  const [passwordAction, setPasswordAction] = useState<SetupPasswordAction>();

  const account = accountPkh
    ? multisigAccounts.find(
        (multisig): multisig is NativeMultisigAccount =>
          isNativeMultisigAccount(multisig) && multisig.address.pkh === accountPkh
      )
    : undefined;
  const setup = account
    ? getEffectiveNativeMultisigSetup(account, network.name)
    : undefined;

  const isLocalBlsSecretKey = (account: ImplicitAccount): account is OwnedBlsAccount =>
    account.type === "secret_key" && account.curve === "bls" && !!account.proof;
  const ownedTz4Accounts = implicitAccounts.filter(isLocalBlsSecretKey);

  // Coordinator creation state
  const [selectedOwnedPkhs, setSelectedOwnedPkhs] = useState<RawPkh[]>([]);
  const [externalParticipants, setExternalParticipants] = useState<NativeMultisigParticipant[]>(
    []
  );
  const participantInput = useJsonPacketInput(parseNativeMultisigParticipant);
  const [participantInputError, setParticipantInputError] = useState<string>();
  const [name, setName] = useState(
    () => initialAccount?.label ?? getNextAvailableAccountLabels("Native Multisig")[0]
  );
  const [aggregated, setAggregated] = useState<{
    address: NativeMultisigAccount["address"];
    publicKey: string;
  }>();
  const [coordinatorChainId, setCoordinatorChainId] = useState<string>();
  const [creationError, setCreationError] = useState<string>();
  const [coordinatorFragmentError, setCoordinatorFragmentError] = useState<string>();
  const coordinatorFragmentInput = useJsonPacketInput(parseNativeMultisigProofFragment);

  // Participant setup state
  const [shareAccountPkh, setShareAccountPkh] = useState<RawPkh>(
    ownedTz4Accounts[0]?.address.pkh ?? ""
  );
  const inviteInput = useJsonPacketInput(parseNativeMultisigInvite);
  const [inviteError, setInviteError] = useState<string>();
  const [inviteReview, setInviteReview] = useState<NativeMultisigInvite>();
  const [isCheckingInvite, setIsCheckingInvite] = useState(false);
  const [participantSignerPkh, setParticipantSignerPkh] = useState<RawPkh>();
  const readyInput = useJsonPacketInput(parseNativeMultisigReady);
  const [readyError, setReadyError] = useState<string>();
  const [completed, setCompleted] = useState(false);

  const selectedOwnedParticipants = selectedOwnedPkhs.flatMap(pkh => {
    const owned = ownedTz4Accounts.find(account => account.address.pkh === pkh);
    if (!owned) {
      return [];
    }
    return [
      {
        ...owned.address,
        publicKey: owned.pk,
        proof: owned.proof,
        label: owned.label,
      } satisfies NativeMultisigParticipant,
    ];
  });
  const freshParticipants = [...selectedOwnedParticipants, ...externalParticipants];

  const participantLocalAccounts = account
    ? implicitAccounts.filter(
        (candidate): candidate is OwnedBlsAccount =>
          isLocalBlsSecretKey(candidate) &&
          account.signers.some(signer => signer.pkh === candidate.address.pkh)
      )
    : [];
  const matchedParticipantLocal = participantLocalAccounts.find(
    account => account.address.pkh === participantSignerPkh
  );
  const selectedParticipantLocalPkh = matchedParticipantLocal
    ? matchedParticipantLocal.address.pkh
    : participantLocalAccounts[0]
      ? participantLocalAccounts[0].address.pkh
      : "";
  const selectedParticipantHasFragment =
    !!selectedParticipantLocalPkh &&
    !!account?.proofFragments?.[selectedParticipantLocalPkh];
  const participantFragmentPkhs = participantLocalAccounts
    .map(candidate => candidate.address.pkh)
    .filter(pkh => !!account?.proofFragments?.[pkh]);
  const allParticipantFragmentsReady =
    participantLocalAccounts.length > 0 &&
    participantLocalAccounts.every(
      candidate => !!account?.proofFragments?.[candidate.address.pkh]
    );
  const displayedParticipantFragment =
    account &&
    selectedParticipantHasFragment &&
    account.proofFragments?.[selectedParticipantLocalPkh]
      ? createNativeMultisigProofFragment(
          account,
          selectedParticipantLocalPkh,
          account.proofFragments[selectedParticipantLocalPkh]
        )
      : undefined;

  const savedSetup = initialAccount?.setup;
  const savedSetupNetworkName = savedSetup?.networkName;
  const setupNetworkNameMismatch =
    !!savedSetupNetworkName &&
    savedSetupNetworkName.toLowerCase() !== network.name.toLowerCase();
  const setupChainToVerify =
    !setupNetworkNameMismatch && savedSetup?.chainId
      ? savedSetup.chainId
      : undefined;
  const setupChainCheckKey =
    setupChainToVerify && initialAccount
      ? `${initialAccount.address.pkh}:${network.name}:${network.rpcUrl}:${setupChainToVerify}`
      : undefined;
  const [setupChainCheck, setSetupChainCheck] = useState<{
    key: string;
    error?: string;
  }>();
  useEffect(() => {
    if (!setupChainCheckKey || !setupChainToVerify) {
      return;
    }
    let cancelled = false;
    getNetworkChainId(network)
      .then(chainId => {
        if (cancelled) {
          return;
        }
        setSetupChainCheck({
          key: setupChainCheckKey,
          error:
            chainId === setupChainToVerify
              ? undefined
              : "This setup belongs to another network chain. Switch to the saved network chain and try again.",
        });
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setSetupChainCheck({
          key: setupChainCheckKey,
          error:
            "Could not verify the network chain ID for this setup. Check the network connection and try again.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [network, setupChainCheckKey, setupChainToVerify]);
  const isCheckingSetupNetwork =
    !!setupChainCheckKey && setupChainCheck?.key !== setupChainCheckKey;
  const setupChainError =
    setupChainCheckKey && setupChainCheck?.key === setupChainCheckKey
      ? setupChainCheck.error
      : undefined;
  const setupNetworkError = setupNetworkNameMismatch
    ? `This setup is for ${savedSetupNetworkName}. Switch to that network first.`
    : setupChainError;
  const shareAccount: OwnedBlsAccount | undefined =
    ownedTz4Accounts.find(account => account.address.pkh === shareAccountPkh) ??
    (ownedTz4Accounts.length > 0 ? ownedTz4Accounts[0] : undefined);
  const participantPackageJson = shareAccount
    ? JSON.stringify(
        createNativeMultisigParticipant({
          ...shareAccount.address,
          publicKey: shareAccount.pk,
          proof: shareAccount.proof,
          label: shareAccount.label,
        }),
        null,
        2
      )
    : undefined;

  const nameValidation = validateName(name.trim());
  const nameError = nameValidation !== true ? String(nameValidation) : undefined;
  const participantInputDisplayError =
    participantInput.error ?? participantInputError;
  const inviteDisplayError = inviteError ?? inviteInput.error;
  const coordinatorFragmentDisplayError =
    coordinatorFragmentInput.error ?? coordinatorFragmentError;
  const readyDisplayError = readyError ?? readyInput.error;

  const chooseRole = (nextRole: SetupRole) => {
    setRole(nextRole);
    setStep(0);
  };

  const backToRoleChooser = () => {
    setRole(undefined);
    setStep(0);
  };

  const goBackToCoordinatorParticipants = () => setStep(0);

  const toggleOwnedParticipant = (pkh: RawPkh) => {
    if (externalParticipants.some(participant => participant.pkh === pkh)) {
      setParticipantInputError("This participant is already in the participant list.");
      return;
    }
    setParticipantInputError(undefined);
    setSelectedOwnedPkhs(previous =>
      previous.includes(pkh) ? previous.filter(value => value !== pkh) : [...previous, pkh]
    );
  };

  const changeParticipantPackage = (value: string) => {
    setParticipantInputError(undefined);
    participantInput.handleChange(value);
  };

  const addExternalParticipant = () => {
    const parsed = participantInput.parsed;
    if (!parsed) {
      return;
    }
    if (freshParticipants.some(participant => participant.pkh === parsed.address)) {
      setParticipantInputError("This participant is already in the participant list.");
      return;
    }
    setExternalParticipants(previous => [
      ...previous,
      {
        type: "implicit",
        pkh: parsed.address,
        publicKey: parsed.publicKey,
        proof: parsed.proof,
        label: parsed.label,
      },
    ]);
    setParticipantInputError(undefined);
    participantInput.reset();
  };

  const removeParticipant = (pkh: RawPkh) => {
    setSelectedOwnedPkhs(previous => previous.filter(value => value !== pkh));
    setExternalParticipants(previous => previous.filter(value => value.pkh !== pkh));
  };

  const continueToCoordinatorReview = () =>
    handleAsyncAction(async () => {
      setCreationError(undefined);
      if (freshParticipants.length < 2) {
        setCreationError("Add at least 2 participants.");
        return;
      }
      const [nextAggregated, nextChainId] = await Promise.all([
        aggregateBlsPublicKeys(
          freshParticipants.map(({ publicKey, proof }) => ({ publicKey, proof })),
          network
        ),
        getNetworkChainId(network),
      ]);
      setAggregated(nextAggregated);
      setCoordinatorChainId(nextChainId);
      setStep(1);
    });

  const createCoordinatorMultisig = () => {
    setCreationError(undefined);
    if (!aggregated || !coordinatorChainId) {
      setCreationError("Participants could not be verified. Go back and try again.");
      return;
    }
    if (multisigAccounts.some(
      multisig => multisig.address.pkh === aggregated.address.pkh
    )) {
      setCreationError(NATIVE_MULTISIG_ALREADY_EXISTS);
      return;
    }
    if (nameValidation !== true) {
      setCreationError(String(nameValidation));
      return;
    }
    const accountToCreate: NativeMultisigAccount = {
      type: "multisig",
      kind: "native",
      scheme: "n-of-n",
      label: name.trim(),
      address: aggregated.address,
      threshold: freshParticipants.length,
      signers: freshParticipants,
      publicKey: aggregated.publicKey,
      setup: {
        role: "coordinator",
        stage: "share-invite",
        networkName: network.name,
        chainId: coordinatorChainId,
      },
    };
    try {
      dispatch(multisigsActions.addNativeMultisig(accountToCreate));
    } catch (error) {
      setCreationError(getErrorMessage(error));
      return;
    }
    setAccountPkh(accountToCreate.address.pkh);
    setStep(2);
  };

  const coordinatorInviteJson = (() => {
    if (!account || !setup?.chainId) {
      return undefined;
    }
    try {
      return JSON.stringify(
        createNativeMultisigInvite(account, {
          networkName: setup.networkName || network.name,
          chainId: setup.chainId,
          label: account.label,
        }),
        null,
        2
      );
    } catch {
      return undefined;
    }
  })();

  const goBackToCoordinatorInvite = () =>
    handleAsyncAction(async () => {
      if (!account) {
        return;
      }
      const chainId =
        setup?.chainId ||
        coordinatorChainId ||
        (await getNetworkChainId(network).catch(() => {
          throw new CustomError("Could not determine the network chain ID");
        }));
      dispatch(
        multisigsActions.setNativeMultisigSetup({
          pkh: account.address.pkh,
          setup: {
            role: "coordinator",
            stage: "share-invite",
            networkName: setup?.networkName || network.name,
            chainId,
          },
        })
      );
      setStep(2);
    });

  const markInviteShared = () => {
    if (!account) {
      return;
    }
    dispatch(
      multisigsActions.setNativeMultisigSetup({
        pkh: account.address.pkh,
        setup: {
          ...(setup ?? {
            networkName: network.name,
            chainId: coordinatorChainId ?? "",
          }),
          role: "coordinator",
          stage: "collect-proof-fragments",
        },
      })
    );
    setStep(3);
  };

  const changeCoordinatorFragment = (value: string) => {
    setCoordinatorFragmentError(undefined);
    coordinatorFragmentInput.handleChange(value);
  };

  const addCoordinatorFragment = () => {
    const parsed = coordinatorFragmentInput.parsed;
    if (!account || !parsed) {
      return;
    }
    try {
      if (account.proofFragments?.[parsed.participant]) {
        throw new CustomError(
          "A proof fragment for this participant has already been received."
        );
      }
      verifyNativeMultisigProofFragment(parsed, account);
      dispatch(
        multisigsActions.setNativeMultisigProofFragment({
          pkh: account.address.pkh,
          participant: parsed.participant,
          fragment: parsed.signature,
        })
      );
      coordinatorFragmentInput.reset();
      setCoordinatorFragmentError(undefined);
    } catch (error) {
      setCoordinatorFragmentError(getErrorMessage(error));
    }
  };

  const startCoordinatorFragment = (participantPkh: RawPkh) => {
    if (!account) {
      return;
    }
    setPasswordAction({
      type: "coordinator-fragment",
      multisigPkh: account.address.pkh,
      participantPkh,
    });
  };

  const aggregateAndSaveProof = () => {
    if (!account) {
      return;
    }
    return handleAsyncAction(async () => {
      const fragments = account.signers.map(signer => {
        const fragment = account.proofFragments?.[signer.pkh];
        if (
          !fragment ||
          !verifyBlsPossessionProof(signer.publicKey, fragment, account.publicKey)
        ) {
          throw new CustomError("All participants must provide a valid proof fragment");
        }
        return fragment;
      });
      const proof = await aggregateNativeMultisigProof(account, fragments, network);
      if (!verifyBlsPossessionProof(account.publicKey, proof)) {
        throw new CustomError("The aggregated proof is not valid for this multisig");
      }
      const resolvedChainId =
        setup?.chainId ||
        (await getNetworkChainId(network).catch(() => {
          throw new CustomError("Could not determine the network chain ID");
        }));
      dispatch(
        multisigsActions.setNativeMultisigProof({
          pkh: account.address.pkh,
          proof,
          setup: {
            role: "coordinator",
            stage: "share-ready",
            networkName: setup?.networkName || network.name,
            chainId: resolvedChainId,
          },
        })
      );
      setStep(4);
    });
  };

  const coordinatorReadyJson = (() => {
    if (!account?.proof) {
      return undefined;
    }
    const resolvedSetup = setup;
    if (!resolvedSetup?.chainId) {
      return undefined;
    }
    try {
      return JSON.stringify(
        createNativeMultisigReady(account, {
          networkName: resolvedSetup.networkName || network.name,
          chainId: resolvedSetup.chainId,
          label: account.label,
        }),
        null,
        2
      );
    } catch {
      return undefined;
    }
  })();

  const finishCoordinatorSetup = () => {
    if (account && account.setup) {
      dispatch(
        multisigsActions.setNativeMultisigSetup({
          pkh: account.address.pkh,
          setup: null,
        })
      );
    }
    close();
  };

  const changeInviteInput = (value: string) => {
    setInviteError(undefined);
    setInviteReview(undefined);
    inviteInput.handleChange(value);
  };

  const goBackFromParticipantInvite = () => {
    if (inviteReview) {
      setInviteReview(undefined);
      setInviteError(undefined);
      return;
    }
    setStep(0);
  };

  const continueParticipantInvite = async () => {
    const parsed = inviteInput.parsed;
    if (!parsed) {
      return;
    }
    setInviteError(undefined);
    setIsCheckingInvite(true);
    try {
      if (parsed.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(
          `This invite is for ${parsed.networkName}. Switch to that network first.`
        );
      }
      const currentChainId = await getNetworkChainId(network).catch(() => {
        throw new CustomError("Could not verify the network chain ID");
      });
      if (currentChainId !== parsed.chainId) {
        throw new CustomError("This invite is for a different network chain.");
      }
      await verifyNativeMultisigDefinitionParticipants(parsed, network);
      const existing = multisigAccounts.find(
        (multisig): multisig is NativeMultisigAccount =>
          isNativeMultisigAccount(multisig) && multisig.address.pkh === parsed.address
      );
      if (existing?.proof) {
        throw new CustomError("This multisig is already added in Amami.");
      }
      if (existing && !sameParticipantDefinition(existing, parsed)) {
        throw new CustomError("A multisig account with this address already exists.");
      }
      setInviteReview(parsed);
    } catch (error) {
      setInviteError(getErrorMessage(error));
    } finally {
      setIsCheckingInvite(false);
    }
  };

  const addInvitedMultisig = () => {
    if (!inviteReview) {
      return;
    }
    setInviteError(undefined);
    const newSetup = {
      role: "participant" as const,
      stage: "generate-proof-fragment" as const,
      networkName: network.name,
      chainId: inviteReview.chainId,
    };
    try {
      const existing = multisigAccounts.find(
        (multisig): multisig is NativeMultisigAccount =>
          isNativeMultisigAccount(multisig) &&
          multisig.address.pkh === inviteReview.address
      );
      if (existing) {
        dispatch(
          multisigsActions.setNativeMultisigSetup({
            pkh: existing.address.pkh,
            setup: newSetup,
          })
        );
        setAccountPkh(existing.address.pkh);
      } else {
        const label = getNextAvailableAccountLabels("Native Multisig")[0];
        const created = nativeMultisigAccountFromInvite(inviteReview, label, newSetup);
        dispatch(multisigsActions.addNativeMultisig(created));
        setAccountPkh(created.address.pkh);
      }
      setInviteReview(undefined);
      inviteInput.reset();
      setStep(2);
    } catch (error) {
      setInviteError(getErrorMessage(error));
    }
  };

  const startParticipantFragment = (signerPkh: RawPkh) => {
    if (!account) {
      return;
    }
    setPasswordAction({ type: "participant-fragment", signerPkh });
  };

  const changeReadyInput = (value: string) => {
    setReadyError(undefined);
    setCompleted(false);
    readyInput.handleChange(value);
  };

  const completeParticipantMultisig = async () => {
    const ready: NativeMultisigReady | undefined = readyInput.parsed;
    if (!account || !ready) {
      return;
    }
    setReadyError(undefined);
    try {
      if (ready.networkName.toLowerCase() !== network.name.toLowerCase()) {
        throw new CustomError(
          `This ready package is for ${ready.networkName}. Switch to that network first.`
        );
      }
      const currentChainId = await getNetworkChainId(network).catch(() => {
        throw new CustomError("Could not verify the network chain ID");
      });
      if (currentChainId !== ready.chainId) {
        throw new CustomError("This ready package is for a different network chain.");
      }
      await verifyNativeMultisigDefinitionParticipants(ready, network);
      if (
        ready.address !== account.address.pkh ||
        ready.publicKey !== account.publicKey ||
        ready.threshold !== account.threshold ||
        ready.participants.length !== account.signers.length ||
        ready.participants.some(
          (participant, index) => participant.address !== account.signers[index]?.pkh
        )
      ) {
        throw new CustomError("This ready package does not match your multisig.");
      }
      dispatch(
        multisigsActions.setNativeMultisigProof({
          pkh: account.address.pkh,
          proof: ready.proof,
          setup: null,
        })
      );
      setCompleted(true);
    } catch (error) {
      setReadyError(getErrorMessage(error));
    }
  };

  const submitPassword = (password: string) =>
    handleAsyncAction(async () => {
      const action = passwordAction;
      if (!action) {
        return;
      }
      if (action.type === "coordinator-fragment") {
        if (!account || account.address.pkh !== action.multisigPkh) {
          return;
        }
        const owned = getImplicitAccount(action.participantPkh);
        if (!owned || owned.type !== "secret_key" || owned.curve !== "bls") {
          throw new CustomError("This participant is not stored in this wallet");
        }
        const secretKey = await getSecretKey(owned, password);
        const signature = await proveBlsPossession(secretKey, account.publicKey);
        createNativeMultisigProofFragment(account, action.participantPkh, signature);
        dispatch(
          multisigsActions.setNativeMultisigProofFragment({
            pkh: account.address.pkh,
            participant: action.participantPkh,
            fragment: signature,
          })
        );
        setPasswordAction(undefined);
        return;
      }
      if (!account) {
        return;
      }
      const signer = participantLocalAccounts.find(
        account => account.address.pkh === action.signerPkh
      );
      if (!signer) {
        throw new CustomError("This account is not a participant in this multisig");
      }
      const secretKey = await getSecretKey(signer, password);
      const signature = await proveBlsPossession(secretKey, account.publicKey);
      createNativeMultisigProofFragment(account, signer.address.pkh, signature);
      dispatch(
        multisigsActions.setNativeMultisigProofFragment({
          pkh: account.address.pkh,
          participant: signer.address.pkh,
          fragment: signature,
        })
      );
      setPasswordAction(undefined);
    });

  const participantDone = () => {
    close();
    toast({
      description:
        "Setup saved. You can finish this multisig later from Pending or the account menu.",
      status: "info",
    });
  };

  const selectedOwnedAccountsWithProof = ownedTz4Accounts;

  return {
    role,
    chooseRole,
    step,
    goToStep: setStep,
    steps: role === "coordinator" ? COORDINATOR_STEPS : PARTICIPANT_STEPS,
    network,
    account,
    setup,
    isLoading,
    passwordAction,
    submitPassword,
    // Coordinator
    ownedTz4Accounts: selectedOwnedAccountsWithProof,
    selectedOwnedPkhs,
    externalParticipants,
    freshParticipants,
    toggleOwnedParticipant,
    participantInput,
    participantInputError,
    participantInputDisplayError,
    changeParticipantPackage,
    addExternalParticipant,
    removeParticipant,
    name,
    changeName: (value: string) => {
      setName(value);
      setCreationError(undefined);
    },
    nameError,
    creationError,
    aggregated,
    continueToCoordinatorReview,
    createCoordinatorMultisig,
    coordinatorInviteJson,
    markInviteShared,
    coordinatorFragmentInput,
    coordinatorFragmentDisplayError,
    changeCoordinatorFragment,
    addCoordinatorFragment,
    startCoordinatorFragment,
    aggregateAndSaveProof,
    coordinatorReadyJson,
    finishCoordinatorSetup,
    coordinatorProofFragments: account?.proofFragments ?? {},
    isCoordinatorLocalSigner: (pkh: RawPkh) => {
      const owned = getImplicitAccount(pkh);
      return !!owned && owned.type === "secret_key" && owned.curve === "bls";
    },
    // Participant
    shareAccountPkh: shareAccount?.address.pkh ?? "",
    setShareAccountPkh,
    participantPackageJson,
    inviteInput,
    inviteDisplayError,
    inviteReview,
    isCheckingInvite,
    changeInviteInput,
    continueParticipantInvite,
    addInvitedMultisig,
    backToRoleChooser,
    goBackToCoordinatorParticipants,
    goBackToCoordinatorInvite,
    goBackFromParticipantInvite,
    participantLocalAccounts,
    selectedParticipantLocalPkh,
    selectedParticipantHasFragment,
    allParticipantFragmentsReady,
    generatedParticipantFragmentsCount: participantFragmentPkhs.length,
    setParticipantSignerPkh,
    startParticipantFragment,
    participantFragmentJson: displayedParticipantFragment
      ? JSON.stringify(displayedParticipantFragment, null, 2)
      : undefined,
    continueParticipantToComplete: () => {
      if (!allParticipantFragmentsReady) {
        return;
      }
      if (account) {
        dispatch(
          multisigsActions.setNativeMultisigStage({
            pkh: account.address.pkh,
            stage: "awaiting-ready",
          })
        );
      }
      setStep(3);
    },
    isCheckingSetupNetwork,
    setupNetworkError,
    participantDone,
    readyInput,
    readyDisplayError,
    changeReadyInput,
    completeParticipantMultisig,
    completed,
    setCompleted,
  };
};
