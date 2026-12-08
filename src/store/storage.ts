/* Armazenamento no aparelho (Android/iOS): banco SQLite local via expo-sqlite/kv-store.
 * Nada sai do celular. */
import Storage from 'expo-sqlite/kv-store';

const KEY = 'daily-maromba/state';

export function loadRaw(): string | null {
  try {
    return Storage.getItemSync(KEY);
  } catch {
    return null;
  }
}

export async function saveRaw(value: string) {
  await Storage.setItem(KEY, value);
}
