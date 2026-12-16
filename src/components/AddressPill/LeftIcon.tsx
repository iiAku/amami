import { type AddressKind } from "@amami/components";
import { type IconProps } from "../../assets/icons/types";
import { memo } from "react";

import { BakerIcon, ContactIcon, KeyIcon } from "../../assets/icons";

const FA_LABELS = {
  "fa1.2": "FA1.2",
  fa2: "FA2",
} as const;

export const LeftIcon = memo(
  ({ addressKind: { type }, ...props }: { addressKind: AddressKind } & IconProps) => {
    switch (type) {
      case "multisig":
        return <KeyIcon data-testid={`${type}-icon`} {...props} />;
      case "fa1.2":
      case "fa2": {
        const testId = (props as { "data-testid"?: string })["data-testid"];

        return (
          <span
            className="
              ms-1 inline-flex shrink-0 items-center font-standard
              text-xs/normal font-semibold tracking-[0.04em] uppercase
            "
            data-testid={testId ?? `${type}-icon`}
            style={{ ...props.style, color: props.stroke ?? "var(--color-gray-450)" }}
          >
            {FA_LABELS[type]}
          </span>
        );
      }

      case "baker":
        return <BakerIcon data-testid={`${type}-icon`} {...props} />;
      case "contact":
        return <ContactIcon data-testid={`${type}-icon`} {...props} />;
      case "unknown":
      case "ledger":
      case "mnemonic":
      case "secret_key":
        return null;
    }
  }
);
