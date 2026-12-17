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
import { CURVE_URL, DERIVATION_PATH_URL } from "../../../views/guides/constants";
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
      subtitle="Choose the derivation path and signing curve for this account."
      title="Derivation Path & Curve"
    >
      <form className="flex flex-col inline-full" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-4 inline-full">
          <div className="flex flex-col min-inline-0" data-testid="derivation-path-field">
            <div className="flex items-center justify-between gap-2 block-5">
              <FormLabel className="mbe-0!" size="sm">
                Derivation Path
              </FormLabel>
              <Switch.Root
                aria-label="Use custom derivation path"
                checked={isCustomPath}
                className="gap-1.5"
                onCheckedChange={() => setIsCustomPath(v => !v)}
                variant="danger"
              >
                <span className="text-xs text-gray-400">
                  {isCustomPath ? "Custom" : "Default"}
                </span>
                <Switch.Control data-testid="custom-path-switch">
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </div>
            <div className="mbs-1">
              {isCustomPath ? (
                <Field.Root invalid={!!errors.derivationPath}>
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
              ) : (
                <Select
                  onChange={newVal => setValue("derivationPathTemplate", newVal)}
                  options={AVAILABLE_DERIVATION_PATH_TEMPLATES}
                  selected={DEFAULT_DERIVATION_PATH_TEMPLATE}
                  testId="derivation-path-select"
                />
              )}
            </div>
            <div className="mbs-2 flex justify-end">
              <ExternalLink href={DERIVATION_PATH_URL}>
                <span className="
                  text-sm font-semibold text-green underline
                  hover:underline
                ">
                  What's a Derivation Path?
                </span>
              </ExternalLink>
            </div>
          </div>
          <div className="flex flex-col min-inline-0" data-testid="curve-field">
            <div className="flex items-center block-5">
              <FormLabel className="mbe-0!" size="sm">
                Curve
              </FormLabel>
            </div>
            <div className="mbs-1">
              <CurveSelect
                onChange={newCurve => {
                  setCurve(newCurve);
                  onCurveChange?.(newCurve);
                }}
                selected={curve}
              />
            </div>
            <div className="mbs-2 flex justify-end">
              <ExternalLink href={CURVE_URL}>
                <span className="
                  text-sm font-semibold text-green underline
                  hover:underline
                ">
                  What's a Curve?
                </span>
              </ExternalLink>
            </div>
          </div>
        </div>
        {isCustomPath && (
          <p className="
            mbs-4 self-center text-center text-xs text-orange inline-85
          ">
            Please write down your derivation path. You may not be able to restore your data if
            you lose it.
          </p>
        )}
        <Button className="mbs-5 inline-full" disabled={!isValid} size="lg" type="submit">
          Continue
        </Button>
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
