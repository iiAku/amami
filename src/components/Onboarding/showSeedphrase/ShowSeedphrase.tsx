import { Button } from "@amami/components";
import { useState } from "react";

import { EyeIcon, EyeSlashIcon, KeyIcon } from "../../../assets/icons";
import { MnemonicWordIndex } from "../MnemonicWordIndex";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep, type ShowSeedphraseStep } from "../OnboardingStep";
import { SecretCopyButton } from "../SecretCopyButton";

export const ShowSeedphrase = ({
  goToStep,
  account,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: ShowSeedphraseStep["account"];
}) => {
  const [isHidden, setIsHidden] = useState(true);

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Please record the following 24 words in sequence in order to restore it in the future."
      title="Record Seed Phrase"
    >
      <div className="flex flex-col">
        <div
          className="
            flex flex-wrap gap-2 overflow-y-auto select-none max-block-[50vh]
          "
        >
          {account.mnemonic.split(" ").map((item, index) => (
            <div
              className="
                flex flex-1 basis-31.5 rounded-sm border border-gray-500 p-1.5
                min-inline-max
              "
              key={index}
            >
              <MnemonicWordIndex index={index} />
              <p
                className="font-mono text-sm whitespace-nowrap"
                data-testid={`mnemonic-word-${index}`}
                style={{ WebkitTextSecurity: isHidden ? "disc" : "none" } as React.CSSProperties}
              >
                {isHidden ? "********" : item}
              </p>
            </div>
          ))}
        </div>
        <div className="mbs-5 flex justify-between gap-4 inline-full">
          <Button
            className="inline-full"
            data-testid="show-seedphrase-button"
            onClick={() => setIsHidden(!isHidden)}
            variant="outline"
          >
            {isHidden ? <EyeSlashIcon /> : <EyeIcon />}
            {isHidden ? "Show" : "Hide"}seed phrase
          </Button>
          <SecretCopyButton value={account.mnemonic} />
        </div>
        <Button
          className="mbs-2 inline-full"
          onClick={_ => goToStep({ type: "verifySeedphrase", account })}
          size="lg"
        >
          OK, I've recorded it
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
