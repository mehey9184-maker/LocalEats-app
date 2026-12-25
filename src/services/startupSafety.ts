/** Browser storage may throw on access or on any individual operation. */
type StartupStorage = Pick<Storage, "getItem" | "removeItem" | "key" | "length">;
type StorageProvider = () => StartupStorage;
const browserStorage: StorageProvider = () => window.localStorage;
export function startupStorageKeys(readStorage: StorageProvider = browserStorage): string[] {
  try {
    const storage = readStorage();
    return Array.from({length: storage.length}, (_, i) => storage.key(i)).filter((key): key is string => key !== null);
  } catch { return []; }
}
export function removeStartupStorage(key: string, readStorage: StorageProvider = browserStorage): void {
  try { readStorage().removeItem(key); } catch { /* unavailable storage does not prevent startup */ }
}
export async function withSessionDeadline<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {timer = setTimeout(() => reject(new Error("ACCOUNT_CHECK_TIMEOUT")), timeoutMs);}),
    ]);
  } finally { if (timer !== undefined) clearTimeout(timer); }
}
/** Recovery only removes obsolete/rebuildable public browse data, never account
 * preferences, consent, carts, sealed update assets or pending pickup records. */
export function clearStartupCaches(readStorage: StorageProvider = browserStorage): void {
  for (const key of ["cached_shops", "localeats:public-directory:names-only:v1"]) removeStartupStorage(key, readStorage);
}
