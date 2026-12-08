/* Versão web (usada só para visualizar o app no navegador): localStorage. */
const KEY = 'daily-maromba/state';

export function loadRaw(): string | null {
  try {
    return globalThis.localStorage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
}

export async function saveRaw(value: string) {
  try {
    globalThis.localStorage?.setItem(KEY, value);
  } catch {
    // armazenamento indisponível (modo privado): o app segue funcionando só em memória
  }
}
