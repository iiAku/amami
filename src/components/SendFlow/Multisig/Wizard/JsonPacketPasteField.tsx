import { Button, Field, Textarea } from "@amami/components";

import { useState } from "react";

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
  pasteLabel = "Paste",
  action,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  testId: string;
  placeholder: string;
  pasteLabel?: string;
  action?: JsonPacketPasteAction;
}) => {
  const [pasteError, setPasteError] = useState<string>();

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteError("The clipboard is empty");
        return;
      }
      setPasteError(undefined);
      onChange(text);
    } catch {
      setPasteError("Could not read the clipboard");
    }
  };

  const displayedError = error ?? pasteError;

  return (
    <Field.Root invalid={!!displayedError}>
      <FormLabel size="sm">{label}</FormLabel>
      <Textarea
        aria-label={label}
        className="font-mono text-xs min-block-32"
        data-testid={testId}
        onChange={event => {
          setPasteError(undefined);
          onChange(event.target.value);
        }}
        placeholder={placeholder}
        value={value}
      />
      <div className="mbs-2 flex gap-2 inline-full">
        <Button
          className="flex-1 min-inline-0"
          data-testid={`${testId}-paste`}
          onClick={() => void paste()}
          size="md"
          type="button"
          variant="secondary"
        >
          {pasteLabel}
        </Button>
        {action && (
          <Button
            className="flex-1 min-inline-0"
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
      </div>
      {displayedError && (
        <FormErrorMessage data-testid={`${testId}-error`}>
          {displayedError}
        </FormErrorMessage>
      )}
    </Field.Root>
  );
};
