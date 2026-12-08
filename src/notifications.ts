/* Notificações locais (sem internet, sem servidor). */
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';

const CHANNEL = 'lembretes';
const REMINDER_PREFIX = 'cade-voce-';

export async function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // com o app aberto, o fim do descanso já aparece na própria tela
      const hide = AppState.currentState === 'active' && n.request.content.title === 'Descanso terminado';
      return { shouldShowBanner: !hide, shouldShowList: !hide, shouldPlaySound: !hide, shouldSetBadge: false };
    },
  });
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- enum reexportado em runtime pelo expo-notifications
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Lembretes de treino', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] });
  }
}

export async function hasPermission() {
  const p = await Notifications.getPermissionsAsync();
  return p.granted;
}

export async function askPermission() {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

/** Reagenda os lembretes "Cadê você?" para os horários informados (apaga os antigos). */
export async function syncReminders(times: number[], name: string) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier.startsWith(REMINDER_PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!(await hasPermission())) return;
  for (const t of times) {
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_PREFIX + t,
      content: { title: 'Cadê você?', body: `${name ? name + ', h' : 'H'}oje é dia de treino e ainda não tem treino registrado. Bora? 💪` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(t), channelId: CHANNEL },
    });
  }
}

/** Aviso de fim do descanso, caso o app esteja em segundo plano. Devolve o id para cancelar. */
export async function scheduleRestDone(seconds: number): Promise<string | undefined> {
  if (seconds < 1 || !(await hasPermission())) return undefined;
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Descanso terminado', body: 'Hora da próxima série!' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.round(seconds), channelId: CHANNEL },
  });
}

export async function cancelNotification(id?: string) {
  if (id) await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

/** Teste: dispara o "Cadê você?" em 3 segundos. */
export async function testReminder(name: string) {
  if (!(await askPermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Cadê você?', body: `${name ? name + ', o' : 'O'}ntem era dia de treino e você não apareceu. Bora hoje? 💪` },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL },
  });
  return true;
}
