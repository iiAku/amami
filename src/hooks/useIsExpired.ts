import { useEffect, useState } from "react";

export const useIsExpired = (expiresAt?: number) => {
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!expiresAt) {
      setIsExpired(false);
      return;
    }

    const check = () => setIsExpired(Date.now() > expiresAt);
    check();
    const interval = setInterval(check, 60_000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return isExpired;
};
