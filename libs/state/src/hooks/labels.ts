import { useMemo } from "react";
import { useAllContacts } from "./contacts";
import { useAllAccounts } from "./getAccountData";
import { useAppSelector } from "./useAppSelector";

export const PROHIBITED_CHARACTERS = "/\\\"'<>:{}$#|`\t\r\n".split("");

/** Hook for validating name for account or contact. */
export const useValidateName = (oldName?: string | undefined) => {
  const isUniqueLabel = useIsUniqueLabel();

  return (name: string) => {
    const trimmedName = name.trim();
    if (trimmedName.length > 256) {
      return "Name should not exceed 256 characters";
    }
    if (PROHIBITED_CHARACTERS.some(char => trimmedName.includes(char))) {
      return "Name contains special character(s)";
    }
    if (trimmedName.length === 0) {
      return "Name should not be empty";
    }
    if (oldName !== undefined && trimmedName === oldName) {
      return "Name was not changed";
    }
    if (!isUniqueLabel(trimmedName)) {
      return "Name must be unique across all accounts and contacts";
    }
    return true;
  };
};

type NextAvailableLabelsOptions = {
  ignoredLabels?: string[];
  reservedLabels?: string[];
};

/** Hook for generating unique account labels. */
export const useGetNextAvailableAccountLabels = () => {
  const isUniqueLabel = useIsUniqueLabel();

  return (
    labelPrefix: string,
    count: number = 1,
    { ignoredLabels = [], reservedLabels = [] }: NextAvailableLabelsOptions = {}
  ) => {
    const labels = [];
    for (let index = 1; labels.length < count; index++) {
      const nextLabel = index === 1 ? labelPrefix : `${labelPrefix} ${index}`;
      if (reservedLabels.includes(nextLabel)) {
        continue;
      }
      if (ignoredLabels.includes(nextLabel) || isUniqueLabel(nextLabel)) {
        labels.push(nextLabel);
      }
    }
    return labels;
  };
};

export const getUsedLabels = ({
  accountLabels,
  multisigLabels,
  contactNames,
}: {
  accountLabels: string[];
  multisigLabels: string[];
  contactNames: string[];
}) => [...accountLabels, ...multisigLabels, ...contactNames];

const useIsUniqueLabel = () => {
  const accounts = useAllAccounts();
  const contacts = useAllContacts();
  const labelsMap = useAppSelector(s => s.multisigs.labelsMap);

  const labels = useMemo(
    () =>
      getUsedLabels({
        accountLabels: accounts.map(account => account.label),
        multisigLabels: Object.values(labelsMap),
        contactNames: Object.values(contacts).map(contact => contact.name),
      }),
    [accounts, contacts, labelsMap]
  );

  return (label: string) => !labels.includes(label);
};
