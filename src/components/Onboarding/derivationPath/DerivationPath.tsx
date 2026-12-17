import {
  AVAILABLE_DERIVATION_PATH_TEMPLATES,
  DEFAULT_DERIVATION_PATH_TEMPLATE,
  type SupportedCurve,
  defaultDerivationPathTemplate,
  deriveSecretKey,
  getDefaultDerivationPath,
} from "@amami/tezos";
import { Button, Field, Input, Switch } from "@amami/components";

import { useState } from "react";
import { useForm } from "react-hook-form";

import { CurveSelect, DEFAULT_CURVE } from "./CurveSelect";
import { SlashIcon } from "../../../assets/icons";
import { DERIVATION_PATH_URL } from "../../../views/guides/constants";
import { ExternalLink } from "../../ExternalLink";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FormLabel } from "../../FormLabel";
import { Select } from "../../Select";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type DerivationPathStep, type OnboardingStep } from "../OnboardingStep";

/**
 * Component represents the derivation path step in the onboarding flow
 * It's used for ledger & mnemonic accounts
 *
 * @param goToStep - function to go to the next step.
 * @param account - ledger/mnemonic account data collected in previous steps.
 */
export const DerivationPath = ({
  goToStep,
  onCurveChange,
  account,
}: {
  goToStep: (step: OnboardingStep) => void;
  onCurveChange?: (curve: SupportedCurve) => void;
  account: DerivationPathStep["account"];
}) => {
  const [isCustomPath, setIsCustomPath] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [curve, setCurve] = useState<SupportedCurve>(account.curve ?? DEFAULT_CURVE);
  const {
    handleSubmit,
    register,
    setValue,
    formState: { isValid, errors },
  } = useForm({
    mode: "onTouched",
    defaultValues: {
      derivationPathTemplate: defaultDerivationPathTemplate,
      derivationPath: getDefaultDerivationPath(0),
    },
  });

  const onSubmit = async ({
    derivationPathTemplate,
    derivationPath,
  }: {
    derivationPathTemplate: string;
    derivationPath: string;
  }) => {
    switch (account.type) {
      case "ledger": {
        if (isCustomPath) {
          return goToStep({
            type: "restoreLedger",
            account: {
              ...account,
              curve,
              derivationPath: normalizeDerivationPath(derivationPath),
            },
          });
        }

        return goToStep({
          type: "restoreLedger",
          account: {
            ...account,
            curve,
            derivationPathTemplate: normalizeDerivationPath(derivationPathTemplate),
          },
        });
      }
      case "mnemonic": {
        if (isCustomPath) {
          /**
           * we cannot guess the derivation path pattern from a custom path
           * so we simply convert a mnemonic account to a secret key one
           * when a custom path is used
           */
          const secretKey = await deriveSecretKey(
            account.mnemonic,
            normalizeDerivationPath(derivationPath),
            curve
          );
          return goToStep({
            type: "masterPassword",
            account: { type: "secret_key", secretKey, label: account.label },
          });
        }
        return goToStep({
          type: "masterPassword",
          account: { ...account, curve, derivationPathTemplate },
        });
      }
    }
  };

  return (
    <ModalContentWrapper
      icon={<SlashIcon />}
      subtitle="Choose a custom derivation path or select the default derivation path and use the default key."
      title="Derivation Path"
    >
      <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
        <div className="mbe-3 flex items-center justify-center inline-full">
          <p className="text-sm" style={{ fontWeight: isCustomPath ? 400 : 600 }}>
            Default Path
          </p>
          <Switch.Root
            className="mx-2.5"

            checked={isCustomPath}
            onCheckedChange={() => setIsCustomPath(v => !v)}
            variant="danger"
          >
            <Switch.HiddenInput />
            <Switch.Control data-testid="custom-path-switch">
              <Switch.Thumb />
            </Switch.Control>
          </Switch.Root>
          <p className="text-sm" style={{ fontWeight: isCustomPath ? 600 : 400 }}>
            Custom Path
          </p>
        </div>
        {isCustomPath && (
          <>
            <div className="mbs-4 mbe-8 flex items-center justify-center">
              <p className="text-center text-xs text-orange inline-85">
                Please write down to your derivation path. You may not be able to restore your data
                if you lose it.
              </p>
            </div>
            <Field.Root className="mbe-5" invalid={!!errors.derivationPath}>
              <Input
                data-testid="custom-path-input"
                {...register("derivationPath", {
                  validate: validateDerivationPath,
                })}
                className="text-center text-sm"
              />
              {errors.derivationPath && (
                <FormErrorMessage data-testid="error-message">
                  {errors.derivationPath.message}
                </FormErrorMessage>
              )}
            </Field.Root>
          </>
        )}
        {!isCustomPath && (
          <Field.Root className="mbs-8 mbe-5">
            <Select
              onChange={newVal => setValue("derivationPathTemplate", newVal)}
              options={AVAILABLE_DERIVATION_PATH_TEMPLATES}
              selected={DEFAULT_DERIVATION_PATH_TEMPLATE}
            />
          </Field.Root>
        )}
        <div className="mbs-4 flex flex-col">
          <Button
            aria-expanded={showAdvanced}
            className="
              self-start text-sm font-normal text-green underline
              hover:underline
            "
            data-testid="advanced-options-toggle"
            onClick={() => setShowAdvanced(value => !value)}
            variant="plain"
          >
            {showAdvanced ? "Hide advanced options" : "Advanced options"}
          </Button>
          {showAdvanced && (
            <Field.Root className="mbs-4">
              <FormLabel size="sm">Curve</FormLabel>
              <CurveSelect
                onChange={newCurve => {
                  setCurve(newCurve);
                  onCurveChange?.(newCurve);
                }}
                selected={curve}
              />
              <p className="mbs-2 text-xs text-gray-400">
                Only change this if you are restoring a wallet that uses another curve.
              </p>
            </Field.Root>
          )}
        </div>
        <Button className="mbs-4 inline-full" disabled={!isValid} size="lg" type="submit">
          Continue
        </Button>

        <ExternalLink className="mbs-8 justify-center" href={DERIVATION_PATH_URL}>
          <p className="
            text-sm font-semibold text-green underline
            hover:underline
          ">
            What's a Derivation Path?
          </p>
        </ExternalLink>
      </form>
    </ModalContentWrapper>
  );
};

export const normalizeDerivationPath = (path: string) =>
  path.trim().toLowerCase().replace("m/", "");

/**
 * A valid derivation path should:
 *  - start with 44'/1729'/
 *  - contain only numbers, single quotes and slashes
 *  - end with a number followed by a single quote
 * Examples:
 *  44'/1729'/0'/0'
 *  44'/1729'/0'/0'/0'
 *  44'/1729'/0'/123'
 *  44'/1729'/0'
 *
 * Note: it doesn't take the `m/` prefix into account
 *
 * @param path - derivation path (not pattern)
 * @returns error message or true if the path is valid
 */
export const validateDerivationPath = (path: string): string | true => {
  const normalized = normalizeDerivationPath(path);
  if (normalized.length === 0) {
    return "Derivation path is required";
  }
  if (!normalized.startsWith("44'/1729'/")) {
    return "Derivation path must start with `44'/1729'/`";
  }
  if (!normalized.match(new RegExp("^44'/1729'/([0-9]+'/)*([0-9]+')$"))) {
    return "Invalid derivation path";
  }
  return true;
};
