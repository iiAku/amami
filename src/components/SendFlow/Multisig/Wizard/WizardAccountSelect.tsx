import { type ImplicitAccount } from "@amami/core";
import { Field } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { AddressAutocomplete } from "../../../AddressAutocomplete";

export const WizardAccountSelect = ({
  label,
  value,
  accounts,
  onChange,
  testId,
}: {
  label: string;
  value: RawPkh;
  accounts: ImplicitAccount[];
  onChange: (pkh: RawPkh) => void;
  testId: string;
}) => {
  const selectedAccount = accounts.find(account => account.address.pkh === value) ?? accounts.at(0);
  const selectedPkh = selectedAccount?.address.pkh ?? value;
  const form = useForm<{ account: string }>({
    mode: "onChange",
    defaultValues: { account: selectedPkh },
  });

  useEffect(() => {
    if (form.getValues("account") !== selectedPkh) {
      form.setValue("account", selectedPkh);
    }
  }, [form, selectedPkh]);

  const contacts = accounts.map(account => ({
    name: account.label,
    pkh: account.address.pkh,
  }));

  return (
    <Field.Root data-testid={testId}>
      <FormProvider {...form}>
        <AddressAutocomplete
          allowUnknown={false}
          contacts={contacts}
          inputName="account"
          keepValid
          key={selectedPkh}
          label={label}
          labelSize="sm"
          onUpdate={pkh => onChange(pkh as RawPkh)}
          suggestionsPlacement="auto"
        />
      </FormProvider>
    </Field.Root>
  );
};
