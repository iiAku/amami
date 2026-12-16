import { type Account, type Contact } from "@amami/core";
import {
  useBakerList,
  useGetOwnedSignersForAccount,
  useVisibleAccounts,
  useVisibleImplicitAccounts,
} from "@amami/state";
import { isAddressValid, parsePkh } from "@amami/tezos";
import { ACCOUNT_NAME_MAX_LENGTH, Input, InputGroup } from "@amami/components";

import { get } from "@amami/utils";
import { useId, useRef, useState } from "react";
import { type FieldValues, type Path, useFormContext } from "react-hook-form";

import { type BaseProps } from "./BaseProps";
import { type IconProps } from "../../assets/icons/types";
import { getSuggestions } from "./getSuggestions";
import { Suggestions } from "./Suggestions";
import { ChevronDownIcon, XMarkIcon } from "../../assets/icons";
import { ACCOUNT_SELECTOR_BALANCE_DECIMALS } from "../AccountSelector/constants";
import { AddressTile } from "../AddressTile/AddressTile";
import { FormLabel } from "../FormLabel";

export const AddressAutocomplete = <T extends FieldValues, U extends Path<T>>({
  contacts,
  isDisabled,
  isLoading = false,
  allowUnknown,
  inputName,
  onUpdate,
  validate,
  label,
  placeholder = "Enter address or contact name",
  suggestionsPlacement = "bottom",
  keepValid,
  style,
  labelSize,
  hideBalance = false,
}: BaseProps<T, U> & { contacts: Contact[] }) => {
  const {
    register,
    setValue,
    formState: { defaultValues },
    getValues,
  } = useFormContext<T>();
  // Cannot avoid this cast because of how types are arranged in UseFormReturn
  const setRealValue = setValue as (
    name: U,
    value: string,
    options: { shouldValidate: boolean }
  ) => void;
  // Use React.useId instead (available in React 18+)
  const inputId = useId();

  const [rawValue, setRawValue] = useState(() => {
    if (keepValid || !defaultValues) {
      return "";
    }
    const defaultAddress = get(defaultValues, inputName);
    if (!defaultAddress) {
      return "";
    }
    return contacts.find(c => c.pkh === defaultAddress)?.name || defaultAddress;
  });
  const [hideSuggestions, setHideSuggestions] = useState(true);
  const [suggestions, setSuggestions] = useState(getSuggestions("", contacts));
  const inputContainerRef = useRef<HTMLDivElement>(null);

  const currentRealValue = getValues(inputName);

  const handleChange = (newValue: string) => {
    setRawValue(newValue);
    setSuggestions(getSuggestions(newValue, contacts));

    const contact = contacts.find(contact => contact.name === newValue || contact.pkh === newValue);
    let newRealValue;
    if (contact !== undefined) {
      newRealValue = contact.pkh;
      setHideSuggestions(true);
    } else if (allowUnknown && isAddressValid(newValue)) {
      newRealValue = newValue;
    } else if (keepValid) {
      return;
    } else {
      newRealValue = "";
    }

    setRealValue(inputName, newRealValue, { shouldValidate: true });
    if (onUpdate) {
      onUpdate(newRealValue);
    }
  };

  let state = "raw_input";

  if (isLoading) {
    state = "selected_tile";
  } else if (isDisabled) {
    state = "disabled_tile";
  } else if (currentRealValue) {
    state = "selected_tile";
  }

  const clearInput = () => {
    handleChange("");
    setHideSuggestions(false);
  };

  return (
    <div data-testid={`address-autocomplete-${inputName}`}>
      <FormLabel htmlFor={inputId} size={labelSize}>
        {label}
      </FormLabel>
      <div className="relative" ref={inputContainerRef}>
        {state === "disabled_tile" && (
          <AddressTile
            balanceDecimals={ACCOUNT_SELECTOR_BALANCE_DECIMALS}
            labelMaxLength={ACCOUNT_NAME_MAX_LENGTH}
            address={parsePkh(currentRealValue)}
            showFullAddress
          />
        )}
        {state === "selected_tile" && (
          <div
            className="
              rounded-sm border border-gray-500 bg-gray-800 py-0 block-12
            "
            data-testid={`selected-address-tile-${currentRealValue}`}
            onClick={clearInput}
          >
            <div
              className="
                flex cursor-pointer items-center justify-between min-inline-0
              "
              data-testid="clear-selected-button"
            >
              <div
                className="flex-1 min-inline-0"
                data-testid="selected-address-content"
              >
                <AddressTile
                  balanceDecimals={ACCOUNT_SELECTOR_BALANCE_DECIMALS}
                  labelMaxLength={ACCOUNT_NAME_MAX_LENGTH}
                  className="bg-transparent pbs-2"
                  address={parsePkh(currentRealValue)}
                  showFullAddress
                />
              </div>
              {keepValid ? (
                <ChevronDownIcon className="me-3" data-testid="chevron-icon" />
              ) : (
                <CrossButton className="me-3.5" />
              )}
            </div>
          </div>
        )}
        {state === "raw_input" && (
          <InputGroup
            endElement={
              rawValue ? (
                <CrossButton className="me-0" onClick={clearInput} />
              ) : (
                <ChevronDownIcon data-testid="chevron-icon" />
              )
            }
          >
            <Input
              aria-label={inputName}
              autoComplete="off"
              id={inputId}
              onBlur={e => {
                e.preventDefault();
                setHideSuggestions(true);
                if (keepValid && currentRealValue !== e.target.value) {
                  // if the user types something invalid and then blurs, we want to keep the last valid value
                  return handleChange(currentRealValue);
                }
                handleChange(e.target.value);
              }}
              onChange={e => handleChange(e.target.value)}
              onFocus={() => setHideSuggestions(false)}
              placeholder={placeholder}
              style={style}
              value={rawValue}
            />
          </InputGroup>
        )}
        <Input
          {...register<U>(inputName, {
            required: "Invalid address or contact name",
            validate,
          })}

          className="mbe-0"
          data-testid={`real-address-input-${inputName}`}
          name={inputName}
          type="hidden"
        />

        {!hideSuggestions && (
          <Suggestions
            anchorRef={inputContainerRef}
            contacts={suggestions}
            hideBalance={hideBalance}
            onChange={handleChange}
            placement={suggestionsPlacement}
          />
        )}
      </div>
    </div>
  );
};

const CrossButton = (props: IconProps) => (
  <XMarkIcon data-testid="clear-input-button" {...props} className="
    me-4 cursor-pointer
  " />
);

export const OwnedImplicitAccountsAutocomplete = <T extends FieldValues, U extends Path<T>>(
  props: BaseProps<T, U>
) => {
  const accounts = useVisibleImplicitAccounts().map(account => ({
    name: account.label,
    pkh: account.address.pkh,
  }));

  return <AddressAutocomplete {...props} contacts={accounts} />;
};

export const OwnedAccountsAutocomplete = <T extends FieldValues, U extends Path<T>>(
  props: BaseProps<T, U>
) => {
  const accounts = useVisibleAccounts().map(account => ({
    name: account.label,
    pkh: account.address.pkh,
  }));

  return <AddressAutocomplete {...props} contacts={accounts} />;
};

export const BakersAutocomplete = <T extends FieldValues, U extends Path<T>>(
  props: BaseProps<T, U>
) => {
  const bakers = useBakerList().map(baker => ({
    name: baker.name,
    pkh: baker.address,
  }));

  return <AddressAutocomplete {...props} contacts={bakers} hideBalance />;
};

export const AvailableSignersAutocomplete = <T extends FieldValues, U extends Path<T>>(
  props: Omit<BaseProps<T, U>, "allowUnknown"> & { account: Account }
) => {
  const getSigners = useGetOwnedSignersForAccount();
  const signers = getSigners(props.account).map(signer => ({
    name: signer.label,
    pkh: signer.address.pkh,
  }));

  return (
    <AddressAutocomplete
      allowUnknown={false}
      contacts={signers}
      isDisabled={signers.length === 1}
      {...props}
    />
  );
};
