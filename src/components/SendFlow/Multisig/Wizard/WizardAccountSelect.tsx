import { Field } from "@amami/components";

import { type RawPkh } from "@amami/tezos";

import { FormLabel } from "../../../FormLabel";

export type WizardAccountOption = {
  pkh: RawPkh;
  label: string;
  detail?: string;
};

export const WizardAccountSelect = ({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string;
  value: RawPkh;
  options: WizardAccountOption[];
  onChange: (pkh: RawPkh) => void;
  testId: string;
}) => (
  <Field.Root>
    <FormLabel size="sm">{label}</FormLabel>
    <select
      className="
        rounded-md border border-gray-500 bg-gray-800 px-3 text-sm text-white
        block-10 inline-full
      "
      data-testid={testId}
      onChange={event => onChange(event.target.value)}
      value={value}
    >
      {options.map(option => (
        <option key={option.pkh} value={option.pkh}>
          {option.label} · {option.detail ?? option.pkh}
        </option>
      ))}
    </select>
  </Field.Root>
);
