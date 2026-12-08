/* Versão web (pré-visualização no navegador): baixa o arquivo e lê o arquivo escolhido. */
import * as DocumentPicker from 'expo-document-picker';

export async function exportBackup(fileName: string, content: string): Promise<'shared' | 'unavailable'> {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'shared';
}

export async function pickBackupText(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return a.file ? a.file.text() : (await fetch(a.uri)).text();
}
