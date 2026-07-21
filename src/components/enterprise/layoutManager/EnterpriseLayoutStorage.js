/**
 * EnterpriseLayoutStorage
 * Sprint I.7
 *
 * Persistenza locale dei layout enterprise.
 * Separato da Dashboard Engine e Business Logic.
 */

const STORAGE_PREFIX = "inteliora.enterprise.layout.";

export const buildLayoutStorageKey = (scope = "default") => {
  return `${STORAGE_PREFIX}${scope}`;
};

export const saveEnterpriseLayout = (scope = "default", layout = []) => {
  if (typeof window === "undefined") return false;

  try {
    const key = buildLayoutStorageKey(scope);
    window.localStorage.setItem(key, JSON.stringify(layout));
    return true;
  } catch {
    return false;
  }
};

export const loadEnterpriseLayout = (scope = "default") => {
  if (typeof window === "undefined") return null;

  try {
    const key = buildLayoutStorageKey(scope);
    const stored = window.localStorage.getItem(key);

    if (!stored) return null;

    return JSON.parse(stored);
  } catch {
    return null;
  }
};

export const resetEnterpriseLayout = (scope = "default") => {
  if (typeof window === "undefined") return false;

  try {
    const key = buildLayoutStorageKey(scope);
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};