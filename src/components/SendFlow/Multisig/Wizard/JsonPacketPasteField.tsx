import { Button, Field, Textarea } from "@amami/components";

import { useState } from "react";

import { FormErrorMessage } from "../../../FormErrorMessage";
import { FormLabel } from "../../../FormLabel";

export const JsonPacketPasteField = ({
  label,
  value,
  onChange,
  error,
  testId,
  placeholder,
  pasteLabel = "Paste",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  testId: string;
  placeholder: string;
  pasteLabel?: string;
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
      <div className="flex items-start gap-2">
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
        <Button
          className="shrink-0"
          data-testid={`${testId}-paste`}
          onClick={() => void paste()}
          size="sm"
          type="button"
          variant="secondary"
        >
          {pasteLabel}
        </Button>
      </div>
      {displayedError && (
        <FormErrorMessage data-testid={`${testId}-error`}>
          {displayedError}
        </FormErrorMessage>
      )}
    </Field.Root>
  );
};
