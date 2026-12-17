import { Button, Field, Textarea } from "@amami/components";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { FormLabel } from "../../../FormLabel";

export type JsonPacketPasteAction = {
  label: string;
  onClick: () => void;
  testId: string;
  disabled?: boolean;
  loading?: boolean;
};

export const JsonPacketPasteField = ({
  label,
  value,
  onChange,
  error,
  testId,
  placeholder,
  action,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  testId: string;
  placeholder: string;
  action?: JsonPacketPasteAction;
}) => (
  <Field.Root invalid={!!error}>
    <FormLabel size="sm">{label}</FormLabel>
    <Textarea
      aria-label={label}
      className="font-mono text-xs min-block-32"
      data-testid={testId}
      onChange={event => onChange(event.target.value)}
      placeholder={placeholder}
      value={value}
    />
    {action && (
      <Button
        className="mbs-2 inline-full"
        data-testid={action.testId}
        disabled={action.disabled}
        loading={action.loading}
        onClick={action.onClick}
        size="md"
        type="button"
        variant="secondary"
      >
        {action.label}
      </Button>
    )}
    {error && (
      <FormErrorMessage data-testid={`${testId}-error`}>
        {error}
      </FormErrorMessage>
    )}
  </Field.Root>
);
