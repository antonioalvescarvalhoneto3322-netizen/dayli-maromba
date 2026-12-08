/* Backup no celular: salva o arquivo e abre o menu de compartilhar (Drive, WhatsApp, e-mail...);
 * para restaurar, a pessoa escolhe o arquivo. Nada é enviado pela internet pelo app. */
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function exportBackup(fileName: string, content: string): Promise<'shared' | 'unavailable'> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(content);
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Salvar backup do Daily Maromba', UTI: 'public.json' });
  return 'shared';
}

/** Devolve o texto do arquivo escolhido, ou null se a pessoa cancelou. */
export async function pickBackupText(): Promise<string | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  return new File(res.assets[0].uri).text();
}
