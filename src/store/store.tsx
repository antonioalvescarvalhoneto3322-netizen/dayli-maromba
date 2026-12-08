import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as RNAppState, Vibration } from 'react-native';
import { cancelNotification, scheduleRestDone, syncReminders } from '@/notifications';
import { AppState, dkey, hydrate, missedYesterday, planReminders } from './model';
import { RestNotifier } from './restNotifier';
import { loadRaw, saveRaw } from './storage';

type Banner = { title: string; body: string } | null;
type Ctx = {
  s: AppState;
  /** Atualiza o estado de forma imutável: recebe o estado atual e devolve o novo. */
  update: (fn: (s: AppState) => AppState) => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
  banner: Banner;
  showBanner: (b: Banner) => void;
  /** source = id da série que iniciou o descanso (opcional). */
  startRest: (seconds: number, source?: string) => void;
  stopRest: () => void;
  addRest: (seconds: number) => void;
};
const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(() => hydrate(loadRaw()));
  const ref = useRef(s);
  useEffect(() => { ref.current = s; }, [s]);
  const [toastMsg, setToast] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [notifier] = useState(() => new RestNotifier(scheduleRestDone, cancelNotification));

  const update = useCallback((fn: (s: AppState) => AppState) => setS((prev) => fn(prev)), []);
  const toast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  // salva no aparelho (com pequeno atraso para agrupar mudanças)
  useEffect(() => {
    const t = setTimeout(() => { saveRaw(JSON.stringify(s)).catch(() => {}); }, 250);
    return () => clearTimeout(t);
  }, [s]);

  // lembretes "Cadê você?": reagenda quando algo que muda os dias de treino é alterado
  const reminderKey = [s.name, s.notifyHour, s.restWeekdays.join(), s.restDates.join(), s.sessions.length, s.cardio.length].join('|');
  useEffect(() => {
    if (!s.name) return;
    const t = setTimeout(() => { syncReminders(planReminders(ref.current, Date.now()), ref.current.name).catch(() => {}); }, 800);
    return () => clearTimeout(t);
  }, [reminderKey, s.name]);

  // aviso dentro do app quando ontem era dia de treino e a pessoa não treinou
  const checkMissed = useCallback(() => {
    const cur = ref.current;
    const today = dkey(Date.now());
    if (!cur.name || cur.lastBanner === today || !missedYesterday(cur, Date.now())) return;
    setS((p) => ({ ...p, lastBanner: today }));
    setBanner({ title: 'Cadê você?', body: `${cur.name}, ontem era dia de treino e você não apareceu. Bora hoje? 💪` });
  }, []);
  useEffect(() => {
    const t = setTimeout(checkMissed, 900);
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') {
        checkMissed();
        syncReminders(planReminders(ref.current, Date.now()), ref.current.name).catch(() => {});
      }
    });
    return () => { clearTimeout(t); sub.remove(); };
  }, [checkMissed, s.name]);

  // fim do descanso com o app aberto
  useEffect(() => {
    if (!s.rest) return;
    const id = setInterval(() => {
      const r = ref.current.rest;
      if (r && Date.now() >= r.end) {
        Vibration.vibrate([0, 300, 120, 300]);
        notifier.stop(r.notificationId);
        setS((p) => ({ ...p, rest: null }));
        toast('Descanso terminado: próxima série!');
      }
    }, 300);
    return () => clearInterval(id);
  }, [s.rest, toast, notifier]);

  /** Guarda o id da notificação no estado (para cancelar mesmo depois de o app ser reaberto). */
  const remember = useCallback((end: number, nid: string | undefined) => {
    if (nid) setS((p) => (p.rest && p.rest.end === end ? { ...p, rest: { ...p.rest, notificationId: nid } } : p));
  }, []);
  const startRest = useCallback((seconds: number, source?: string) => {
    const end = Date.now() + seconds * 1000;
    notifier.stop(ref.current.rest?.notificationId);
    setS((p) => ({ ...p, rest: { total: seconds, end, source } }));
    notifier.start(seconds).then((nid) => remember(end, nid)).catch(() => {});
  }, [notifier, remember]);
  const stopRest = useCallback(() => {
    notifier.stop(ref.current.rest?.notificationId);
    setS((p) => (p.rest ? { ...p, rest: null } : p));
  }, [notifier]);
  const addRest = useCallback((seconds: number) => {
    const r = ref.current.rest;
    if (!r) return;
    const end = r.end + seconds * 1000;
    notifier.stop(r.notificationId);
    setS((p) => (p.rest ? { ...p, rest: { total: p.rest.total + seconds, end, source: p.rest.source } } : p));
    notifier.start((end - Date.now()) / 1000).then((nid) => remember(end, nid)).catch(() => {});
  }, [notifier, remember]);

  const value = useMemo(() => ({ s, update, toast, toastMsg, banner, showBanner: setBanner, startRest, stopRest, addRest }), [s, update, toast, toastMsg, banner, startRest, stopRest, addRest]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const c = useContext(StoreContext);
  if (!c) throw new Error('useStore precisa estar dentro de StoreProvider');
  return c;
}

/** Re-renderiza a cada intervalo (para cronômetros). */
export function useNow(ms = 1000, active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms, active]);
  return now;
}
