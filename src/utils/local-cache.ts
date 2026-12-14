/** Safe JSON helpers over localStorage, shared by the UI caches. */
export const readLocalCache = <T,>(key: string): T | null => {
  if (typeof localStorage === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem(key);

    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

export const writeLocalCache = (key: string, value: unknown) => {
  if (typeof localStorage === "undefined") {
    return;
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A storage failure must never break the UI.
  }
};
