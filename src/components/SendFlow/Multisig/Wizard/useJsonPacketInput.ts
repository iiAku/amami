import { CustomError } from "@amami/utils";

import { useState } from "react";

export const useJsonPacketInput = <T,>(parse: (raw: string) => T) => {
  const [raw, setRaw] = useState("");
  const [parsed, setParsed] = useState<T>();
  const [error, setError] = useState<string>();

  const handleChange = (value: string) => {
    setRaw(value);
    if (!value.trim()) {
      setParsed(undefined);
      setError(undefined);
      return;
    }
    try {
      setParsed(parse(value));
      setError(undefined);
    } catch (parseError) {
      setParsed(undefined);
      setError(
        parseError instanceof CustomError ? parseError.message : "Invalid JSON"
      );
    }
  };

  const reset = () => {
    setRaw("");
    setParsed(undefined);
    setError(undefined);
  };

  return { raw, parsed, error, setError, handleChange, reset };
};
