/* Modelo de dados e regras do app. Tudo aqui é puro (sem React, sem armazenamento),
 * para poder ser testado. "now" é sempre um parâmetro. */
import { EXERCISES, Exercise, GROUPS, GroupId, isCardio } from '@/data/catalog';

export const DAY = 86_400_000;

/** cardio: item de cardio (esteira, bike, escada...): só cronômetro, sem séries, repetições, carga nem descanso. */
export type WorkoutItem = { exId: string; sets: number; reps: number; kg: number; rest: number; cardio?: boolean };
export type Workout = { id: string; name: string; items: WorkoutItem[] };
export type SetLog = { exId: string; kg: number; reps: number; done: boolean };
/** Série do treino em andamento: tem id estável para a tela não confundir séries ao incluir/remover. */
export type ActiveSet = SetLog & { id: string };
export type Session = { id: string; workoutId: string; name: string; date: number; sec: number; sets: SetLog[]; volume: number; cardio?: { exId: string; sec: number }[] };
/** Sessão de cardio. exId liga ao exercício do catálogo (Esteira, Bike, Escada); registros antigos só têm o nome. */
export type Cardio = { id: string; date: number; type: string; sec: number; exId?: string };
/** Cronômetro de um cardio dentro do treino em andamento (acc = segundos já marcados; run = quando foi ligado). */
export type ActiveCardio = { exId: string; acc: number; run: number | null };
/** cardio e order não existiam em treinos em andamento salvos por versões anteriores. */
export type ActiveSession = { workoutId: string; name: string; start: number; sets: ActiveSet[]; rest: Record<string, number>; cardio?: ActiveCardio[]; order?: string[] };
/** source = id da série que iniciou o descanso (para cancelá-lo se a série for desmarcada). */
export type RestTimer = { total: number; end: number; notificationId?: string; source?: string };
export type CardioTimer = { type: string; acc: number; run: number | null; exId?: string };

export type AppState = {
  version: 1;
  name: string;
  created: number;
  restWeekdays: number[]; // 0 = domingo
  restDates: string[]; // 'AAAA-MM-DD'
  weeklyGoal: number;
  notifyHour: number;
  lastBanner: string;
  demo: boolean;
  workouts: Workout[];
  sessions: Session[];
  cardio: Cardio[];
  custom: Exercise[];
  active: ActiveSession | null;
  rest: RestTimer | null;
  cardioTimer: CardioTimer | null;
};

export function blankState(now = Date.now()): AppState {
  return {
    version: 1, name: '', created: now, restWeekdays: [0], restDates: [], weeklyGoal: 4, notifyHour: 20, lastBanner: '', demo: false,
    workouts: [], sessions: [], cardio: [], custom: [], active: null, rest: null, cardioTimer: null,
  };
}

/** Lê o estado salvo, completando campos que versões antigas não tinham. */
export function hydrate(raw: string | null, now = Date.now()): AppState {
  if (!raw) return blankState(now);
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return blankState(now);
    const st: AppState = { ...blankState(now), ...parsed, version: 1 };
    // treinos em andamento salvos por versões anteriores não tinham id nas séries
    if (st.active) st.active = { ...st.active, sets: st.active.sets.map((x) => (x.id ? x : { ...x, id: uid() })) };
    return st;
  } catch {
    return blankState(now);
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ---------- datas ----------
export const dkey = (d: number | Date) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const startOfDay = (d: number | Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
/** Soma dias de calendário (seguro em mudança de horário de verão). */
export const addDays = (d: number, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.getTime(); };
/** Semanas começam na segunda-feira. */
export const weekStart = (d: number) => { const s = startOfDay(d); const wd = (new Date(s).getDay() + 6) % 7; return addDays(s, -wd); };

const MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const dshort = (d: number) => { const x = new Date(d); return `${x.getDate()} ${MON[x.getMonth()]}`; };
export const fmtTime = (secs: number) => {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
};
/** Duração por extenso e curta: "45 s", "12 min", "1 h 05 min". */
export const fmtDuration = (secs: number) => {
  const s = Math.max(0, Math.round(secs));
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
};
const nf1 = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
const thousands = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const fmtKg = (n: number) => nf1(n);
/** "3.870 kg" ou "12,4 t". */
export const fmtLoad = (n: number) => (n >= 10000 ? `${nf1(n / 1000)} t` : `${thousands(n)} kg`);
export const fmtInt = thousands;
/** Uma casa decimal com vírgula: 1 → "1,0". */
export const fmtDec1 = (n: number) => n.toFixed(1).replace('.', ',');
/** Concordância: singular só para valores entre 0 e 2 (exclusive), como "1 treino" e "1,5 treino". */
export const plural = (n: number, one: string, many: string) => (n !== 0 && Math.abs(n) < 2 ? one : many);
/** "1 exercício", "3 exercícios". */
export const count = (n: number, one: string, many: string) => `${n} ${plural(n, one, many)}`;
/** Número e unidade separados, para caber em blocos estreitos: { v: '3.870', u: 'kg' }. */
export const loadParts = (n: number) => (n >= 10000 ? { v: nf1(n / 1000), u: 't' } : { v: thousands(n), u: 'kg' });
/** Aceita "12,5" e "12.5". */
export const parseNum = (s: string) => { const v = parseFloat(s.replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : 0; };

// ---------- exercícios ----------
export const GROUP_NAME: Record<string, string> = Object.fromEntries(GROUPS.map((g) => [g.id, g.name]));
export const allExercises = (s: AppState) => EXERCISES.concat(s.custom);
const byIdCache = new Map(EXERCISES.map((e) => [e.id, e]));
export const findExercise = (s: AppState, id: string) => byIdCache.get(id) ?? s.custom.find((e) => e.id === id);
export const normName = (n: string) => n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export type CatalogFilter = { q: string; group: GroupId | 'todos' | 'calistenia'; loc: 'todos' | 'academia' | 'casa'; gear: string };
export const emptyFilter: CatalogFilter = { q: '', group: 'todos', loc: 'todos', gear: 'todos' };
// palavras que não ajudam a achar o exercício ("remada na máquina" = "remada máquina")
const STOP = new Set(['a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'com', 'na', 'no', 'nas', 'nos', 'em', 'para']);
/** Busca por palavras, em qualquer ordem e sem acento: "remada maquina" acha "Remada na máquina" e "Remada articulada
 * na máquina". Também procura no equipamento ("polia", "banco"); quem tem as palavras no nome aparece primeiro. */
export function filterExercises(list: Exercise[], f: CatalogFilter) {
  const words = normName(f.q).split(' ').filter((w) => w && !STOP.has(w));
  const out = list.filter((e) => {
    if (f.group === 'calistenia') { if (!e.cal) return false; } else if (f.group !== 'todos' && !e.groups.includes(f.group)) return false;
    if (f.loc !== 'todos' && !e.loc.includes(f.loc)) return false;
    if (f.gear !== 'todos' && e.gear !== f.gear) return false;
    if (words.length) {
      const hay = normName(e.name + ' ' + e.equip);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  if (!words.length) return out;
  const inName = (e: Exercise) => { const n = normName(e.name); return words.every((w) => n.includes(w)); };
  return [...out.filter(inName), ...out.filter((e) => !inName(e))];
}

const TPL_BY_GROUP: Record<GroupId, string> = {
  biceps: 'curl', triceps: 'pushdown', peito: 'pushup', costas: 'row_bent', dorsais: 'pullup', quadriceps: 'squat_air',
  posterior: 'hinge', gluteos: 'bridge', panturrilha: 'calf_stand', ombros: 'press', antebraco: 'wrist_curl', abdomen: 'crunch', cardio: 'jog',
};
const PK_BY_GROUP: Record<GroupId, string> = {
  biceps: 'biceps', triceps: 'triceps', peito: 'chest', costas: 'midback', dorsais: 'lats', quadriceps: 'quads', posterior: 'hams',
  gluteos: 'glutes', panturrilha: 'calves', ombros: 'delts', antebraco: 'forearm', abdomen: 'abs', cardio: 'quads',
};

export const EXERCISE_NAME_MAX = 50;
export type NewExerciseInput = { name: string; group: GroupId; bodyweight: boolean; loc: 'a' | 'c' | 'ac'; desc: string };
/** Valida e cria um exercício do usuário. Devolve o erro em texto ou o exercício. */
export function makeCustomExercise(s: AppState, input: NewExerciseInput): { error: string } | { exercise: Exercise } {
  let name = input.name.trim().replace(/\s+/g, ' ');
  if (!name) return { error: 'Dê um nome ao exercício.' };
  if (name.length > EXERCISE_NAME_MAX) return { error: `O nome pode ter no máximo ${EXERCISE_NAME_MAX} caracteres (agora tem ${name.length}).` };
  name = name.charAt(0).toUpperCase() + name.slice(1);
  if (allExercises(s).some((e) => normName(e.name) === normName(name))) return { error: 'Já existe um exercício com esse nome no catálogo.' };
  let id = 'meu-' + normName(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  while (findExercise(s, id)) id += '-2';
  const g = input.group;
  const loc = input.loc.split('').map((c) => (c === 'a' ? 'academia' : 'casa')) as Exercise['loc'];
  const base = { id, name, groups: [g], group: g, loc, tpl: TPL_BY_GROUP[g], pk: [PK_BY_GROUP[g]], sk: [], steps: [], err: [], custom: true, image: id + '.webp' };
  if (g === 'cardio') {
    // cardio criado pela pessoa (elíptico, corda, corrida...): só cronômetro, como a esteira, a bike e a escada
    return {
      exercise: {
        ...base, gear: 'cd', prim: 'Condicionamento cardiorrespiratório', sec: '—', diff: 'Personalizado', equip: 'Cardio',
        start: input.desc.trim() || 'Cardio adicionado por você.', resp: 'Respire de forma ritmada, sem prender o ar.',
        seg: 'Comece devagar e aumente o ritmo aos poucos.', nota: 'Cardio criado por você: só cronômetro. A ilustração é genérica.', cal: false,
      },
    };
  }
  return {
    exercise: {
      ...base, gear: input.bodyweight ? 'bw' : 'db', prim: GROUP_NAME[g], sec: '—',
      diff: 'Personalizado', equip: input.bodyweight ? 'Peso corporal' : 'Com carga', start: input.desc.trim() || 'Exercício adicionado por você.',
      resp: 'Expire na fase de esforço e inspire no retorno.',
      seg: 'Escolha uma carga e uma amplitude adequadas à sua capacidade.', nota: 'Exercício criado por você. A ilustração é genérica do grupo muscular.',
      cal: input.bodyweight,
    },
  };
}

// ---------- treinos e sessões ----------
export const volumeOf = (sets: SetLog[]) => sets.filter((x) => x.done).reduce((a, x) => a + (x.kg || 0) * (x.reps || 0), 0);

export function addToWorkout(w: Workout, ex: Exercise): Workout {
  if (w.items.some((i) => i.exId === ex.id)) return w;
  const item: WorkoutItem = isCardio(ex)
    ? { exId: ex.id, sets: 0, reps: 0, kg: 0, rest: 0, cardio: true }
    : { exId: ex.id, sets: 3, reps: ex.cal ? 12 : 10, kg: 0, rest: 90 };
  return { ...w, items: [...w.items, item] };
}

/** Coloca ou tira o exercício do treino. Idempotente: repetir a mesma operação não duplica nem falha. */
export function setInWorkout(w: Workout, ex: Exercise, include: boolean): Workout {
  return include ? addToWorkout(w, ex) : { ...w, items: w.items.filter((i) => i.exId !== ex.id) };
}

/** Liga/desliga o exercício no treino (modo "escolher" do catálogo). */
export function toggleInWorkout(w: Workout, ex: Exercise): { workout: Workout; added: boolean } {
  const added = !w.items.some((i) => i.exId === ex.id);
  return { workout: setInWorkout(w, ex, added), added };
}

export const WORKOUT_NAME_MAX = 40;
/** Valida o nome do treino sem alterá-lo: nunca corta nem troca o texto em silêncio. */
export function validateWorkoutName(raw: string): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.trim();
  if (!name) return { ok: false, error: 'Dê um nome ao treino.' };
  if (name.length > WORKOUT_NAME_MAX) return { ok: false, error: `O nome pode ter no máximo ${WORKOUT_NAME_MAX} caracteres (agora tem ${name.length}).` };
  return { ok: true, name };
}

export function startActive(w: Workout, now: number): ActiveSession {
  const sets: ActiveSet[] = [];
  const rest: Record<string, number> = {};
  const cardio: ActiveCardio[] = [];
  for (const it of w.items) {
    if (it.cardio) { cardio.push({ exId: it.exId, acc: 0, run: null }); continue; }
    rest[it.exId] = it.rest;
    for (let i = 0; i < it.sets; i++) sets.push({ id: uid(), exId: it.exId, kg: it.kg || 0, reps: it.reps, done: false });
  }
  return { workoutId: w.id, name: w.name, start: now, sets, rest, cardio, order: w.items.map((i) => i.exId) };
}

// ---------- cardio dentro do treino (só cronômetro) ----------
/** Segundos marcados no cronômetro (contando o trecho que está rodando agora). */
export const cardioElapsed = (c: { acc: number; run: number | null }, now: number) => c.acc + (c.run ? Math.max(0, now - c.run) / 1000 : 0);

/** Liga ou pausa o cronômetro de um cardio do treino. Ligar um pausa o outro que estiver rodando (um aparelho por vez). */
export function toggleSessionCardio(a: ActiveSession, exId: string, now: number): ActiveSession {
  const list = a.cardio ?? [];
  const cur = list.find((c) => c.exId === exId);
  if (!cur) return a;
  const starting = !cur.run;
  return {
    ...a,
    cardio: list.map((c) => {
      if (c.exId === exId) return starting ? { ...c, run: now } : { ...c, acc: cardioElapsed(c, now), run: null };
      return starting && c.run ? { ...c, acc: cardioElapsed(c, now), run: null } : c;
    }),
  };
}

export function resetSessionCardio(a: ActiveSession, exId: string): ActiveSession {
  return { ...a, cardio: (a.cardio ?? []).map((c) => (c.exId === exId ? { ...c, acc: 0, run: null } : c)) };
}

/** Ordem dos exercícios na tela do treino: a do treino, sem perder exercícios que só existam nas séries. */
export function activeOrder(a: ActiveSession): string[] {
  const ids = [...(a.order ?? []), ...a.sets.map((x) => x.exId), ...(a.cardio ?? []).map((c) => c.exId)];
  return [...new Set(ids)];
}

// ---------- séries do treino em andamento (sempre por id, nunca por posição) ----------
/** O que o cronômetro de descanso deve fazer depois de uma ação na série. */
export type RestCommand = { kind: 'start'; seconds: number; source: string } | { kind: 'stop' } | null;

export function patchSet(a: ActiveSession, id: string, patch: Partial<Pick<SetLog, 'kg' | 'reps'>>): ActiveSession {
  return { ...a, sets: a.sets.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
}

/** Marca/desmarca a série. Marcar inicia o descanso; desmarcar a série que iniciou o descanso atual o cancela. */
export function toggleSetDone(a: ActiveSession, id: string, rest: RestTimer | null): { active: ActiveSession; rest: RestCommand } {
  const x = a.sets.find((y) => y.id === id);
  if (!x) return { active: a, rest: null };
  const done = !x.done;
  const active = { ...a, sets: a.sets.map((y) => (y.id === id ? { ...y, done, reps: done && !y.reps ? 10 : y.reps } : y)) };
  if (done) return { active, rest: { kind: 'start', seconds: a.rest[x.exId] || 90, source: id } };
  return { active, rest: rest?.source === id ? { kind: 'stop' } : null };
}

/** Remove a série; se ela iniciou o descanso atual, o descanso é cancelado. */
export function removeSet(a: ActiveSession, id: string, rest: RestTimer | null): { active: ActiveSession; rest: RestCommand } {
  return { active: { ...a, sets: a.sets.filter((x) => x.id !== id) }, rest: rest?.source === id ? { kind: 'stop' } : null };
}

/** Adiciona uma série depois da última série do exercício, copiando carga e repetições dela. */
export function addSet(a: ActiveSession, exId: string): ActiveSession {
  let at = -1;
  a.sets.forEach((x, j) => { if (x.exId === exId) at = j; });
  const last = a.sets[at];
  const sets = [...a.sets];
  sets.splice(at + 1, 0, { id: uid(), exId, kg: last?.kg ?? 0, reps: last?.reps ?? 10, done: false });
  return { ...a, sets };
}

export function bestByExercise(sessions: Session[]) {
  const best: Record<string, number> = {};
  for (const s of sessions) for (const x of s.sets) if (x.done && x.kg > 0) best[x.exId] = Math.max(best[x.exId] ?? 0, x.kg);
  return best;
}

/** Fecha o treino em andamento. Devolve a sessão salva, as novas marcas pessoais e o cardio marcado.
 * O tempo de cada cardio do treino vira uma sessão de cardio (aparece no relatório de cardio).
 * null = nada feito (nenhuma série marcada e nenhum tempo de cardio). */
export function finishActive(s: AppState, now: number): { state: AppState; session: Session; prs: { exId: string; kg: number }[]; cardio: Cardio[] } | null {
  const a = s.active;
  if (!a) return null;
  const cardioDone = (a.cardio ?? []).map((c) => ({ exId: c.exId, sec: Math.round(cardioElapsed(c, now)) })).filter((c) => c.sec >= 1);
  if (!a.sets.some((x) => x.done) && !cardioDone.length) return null;
  const prev = bestByExercise(s.sessions);
  const session: Session = { id: uid(), workoutId: a.workoutId, name: a.name, date: a.start, sec: Math.round((now - a.start) / 1000), sets: a.sets.map((x) => ({ exId: x.exId, kg: x.kg, reps: x.reps, done: x.done })), volume: volumeOf(a.sets) };
  if (cardioDone.length) session.cardio = cardioDone;
  const cardio: Cardio[] = cardioDone.map((c) => ({ id: uid(), date: a.start, type: findExercise(s, c.exId)?.name ?? 'Cardio', sec: c.sec, exId: c.exId }));
  const mine = bestByExercise([session]);
  const prs = Object.entries(mine).filter(([id, kg]) => kg > (prev[id] ?? 0)).map(([exId, kg]) => ({ exId, kg }));
  return { state: { ...s, sessions: [...s.sessions, session], cardio: [...s.cardio, ...cardio], active: null, rest: null }, session, prs, cardio };
}

// ---------- dias: treino, descanso, falta ----------
export type DayState = 'done' | 'rest' | 'miss' | 'fut';
export function trainedOn(s: AppState, key: string) {
  return s.sessions.some((x) => dkey(x.date) === key) || s.cardio.some((x) => dkey(x.date) === key);
}
export const isRestDay = (s: AppState, d: number) => s.restWeekdays.includes(new Date(d).getDay()) || s.restDates.includes(dkey(d));
export function dayState(s: AppState, d: number, now: number): DayState {
  if (trainedOn(s, dkey(d))) return 'done';
  if (isRestDay(s, d)) return 'rest';
  if (startOfDay(d) >= startOfDay(now)) return 'fut';
  if (startOfDay(d) < startOfDay(s.created) && !s.demo) return 'fut';
  return 'miss';
}
/** Dias seguidos cumprindo o plano (dias de descanso não quebram a sequência). */
export function streak(s: AppState, now: number) {
  let n = 0;
  let d = startOfDay(now);
  if (dayState(s, d, now) === 'fut') d = addDays(d, -1);
  for (let i = 0; i < 1000; i++) {
    const st = dayState(s, d, now);
    if (st === 'done') n++;
    else if (st !== 'rest') break;
    d = addDays(d, -1);
  }
  return n;
}
/** Ontem era dia de treino e não houve treino? (usado no aviso ao abrir o app) */
export const missedYesterday = (s: AppState, now: number) => dayState(s, addDays(startOfDay(now), -1), now) === 'miss';

/** Horários dos lembretes "Cadê você?": no horário escolhido, em cada dia de treino ainda sem treino registrado. */
export function planReminders(s: AppState, now: number, days = 14): number[] {
  const out: number[] = [];
  const today = startOfDay(now);
  for (let i = 0; i < days; i++) {
    const d = addDays(today, i);
    if (isRestDay(s, d) || trainedOn(s, dkey(d))) continue;
    const at = new Date(d); at.setHours(s.notifyHour, 0, 0, 0);
    if (at.getTime() > now) out.push(at.getTime());
  }
  return out;
}

// ---------- relatórios ----------
export type WeekPoint = { start: number; v: number };
export function weekly(n: number, now: number, fn: (a: number, b: number) => number): WeekPoint[] {
  const ws = weekStart(now);
  const out: WeekPoint[] = [];
  for (let i = n - 1; i >= 0; i--) { const a = addDays(ws, -7 * i), b = addDays(a, 7); out.push({ start: a, v: fn(a, b) }); }
  return out;
}
export const weeklyVolume = (s: AppState, now: number, n = 8) => weekly(n, now, (a, b) => s.sessions.filter((x) => x.date >= a && x.date < b).reduce((t, x) => t + x.volume, 0));
export const weeklyFrequency = (s: AppState, now: number, n = 8) => weekly(n, now, (a, b) => new Set(s.sessions.filter((x) => x.date >= a && x.date < b).map((x) => dkey(x.date))).size);
export const weeklyCardioMin = (s: AppState, now: number, n = 8) => weekly(n, now, (a, b) => Math.round(s.cardio.filter((x) => x.date >= a && x.date < b).reduce((t, x) => t + x.sec, 0) / 60));

// ---------- cardio (relatório) ----------
/** Nomes que o cronômetro de cardio usava antes e que correspondem a aparelhos do catálogo. */
const CARDIO_ALIAS: Record<string, string> = { bicicleta: 'bike', 'bicicleta ergometrica': 'bike', 'simulador de escada': 'escada' };
/** A qual exercício de cardio o registro pertence (assim "Bicicleta", de antes, soma junto com "Bike"). */
export function cardioExId(s: AppState, c: Pick<Cardio, 'type' | 'exId'>): string | undefined {
  const ok = (id?: string) => (id && isCardio(findExercise(s, id)) ? id : undefined);
  const n = normName(c.type);
  return ok(c.exId) ?? ok(CARDIO_ALIAS[n]) ?? allExercises(s).find((e) => isCardio(e) && normName(e.name) === n)?.id;
}
/** Nome para mostrar: o do exercício de cardio, quando há um; senão, o que foi gravado. */
export const cardioName = (s: AppState, c: Pick<Cardio, 'type' | 'exId'>) => {
  const id = cardioExId(s, c);
  return (id && findExercise(s, id)?.name) || c.type;
};

export type CardioTypeStat = { key: string; name: string; exId?: string; sec: number; count: number; last: number };
export type CardioReport = {
  totalSec: number; count: number; weekSec: number; prevWeekSec: number; longest: number;
  byType: CardioTypeStat[]; recent: (Cardio & { name: string })[];
};
/** Resumo do cardio nas últimas `weeks` semanas (incluindo a atual): total, semana, por aparelho e últimas sessões. */
export function cardioReport(s: AppState, now: number, weeks = 8): CardioReport {
  const ws = weekStart(now), next = addDays(ws, 7);
  const between = (a: number, b: number) => s.cardio.filter((x) => x.date >= a && x.date < b);
  const sum = (l: Cardio[]) => l.reduce((t, x) => t + x.sec, 0);
  const inRange = between(addDays(ws, -7 * (weeks - 1)), next);
  const map = new Map<string, CardioTypeStat>();
  for (const x of inRange) {
    const exId = cardioExId(s, x);
    const key = exId ?? 'tipo:' + normName(x.type);
    const st = map.get(key) ?? { key, name: cardioName(s, x), exId, sec: 0, count: 0, last: 0 };
    st.sec += x.sec;
    st.count++;
    st.last = Math.max(st.last, x.date);
    map.set(key, st);
  }
  return {
    totalSec: sum(inRange), count: inRange.length,
    weekSec: sum(between(ws, next)), prevWeekSec: sum(between(addDays(ws, -7), ws)),
    longest: Math.max(0, ...inRange.map((x) => x.sec)),
    byType: [...map.values()].sort((a, b) => b.sec - a.sec),
    recent: [...s.cardio].sort((a, b) => b.date - a.date).slice(0, 6).map((x) => ({ ...x, name: cardioName(s, x) })),
  };
}

/** Variação da carga total: últimas 4 semanas contra as 4 anteriores (em %). null se não há base. */
/** Média de dias com treino por semana no período do relatório (padrão: 8 semanas, incluindo a atual).
 * Conta só as semanas desde o começo do uso do app, para não diluir quem começou há pouco.
 * null = nenhum treino registrado. */
export function averagePerWeek(s: AppState, now: number, weeks = 8): number | null {
  if (!s.sessions.length) return null;
  const thisWeek = weekStart(now);
  const periodStart = addDays(thisWeek, -7 * (weeks - 1));
  const first = Math.min(s.created, ...s.sessions.map((x) => x.date));
  const start = Math.max(periodStart, weekStart(first));
  const end = addDays(thisWeek, 7);
  const nWeeks = Math.max(1, Math.round((thisWeek - start) / (7 * DAY)) + 1);
  const days = new Set(s.sessions.filter((x) => x.date >= start && x.date < end).map((x) => dkey(x.date))).size;
  return days / nWeeks;
}

/** Evolução da carga comparando só semanas COMPLETAS: as 4 últimas terminadas contra as 4 anteriores.
 * A semana atual fica de fora porque ainda não acabou (ela fazia a evolução parecer menor no início da semana). */
export function completeWeeksEvolution(s: AppState, now: number) {
  return evolutionPct(weeklyVolume(s, now, 9).slice(0, 8));
}

export function evolutionPct(vol: WeekPoint[]) {
  const last = vol.slice(-4).reduce((a, d) => a + d.v, 0), prev = vol.slice(-8, -4).reduce((a, d) => a + d.v, 0);
  if (!prev) return null;
  return Math.round(((last - prev) / prev) * 100);
}

export type PR = { exId: string; first: number; best: number; date: number; hist: number[] };
export function personalRecords(s: AppState): PR[] {
  const map: Record<string, PR> = {};
  for (const sess of [...s.sessions].sort((a, b) => a.date - b.date)) {
    const best = bestByExercise([sess]);
    for (const [exId, kg] of Object.entries(best)) {
      const r = map[exId] ?? (map[exId] = { exId, first: kg, best: 0, date: 0, hist: [] });
      r.hist.push(kg);
      if (kg > r.best) { r.best = kg; r.date = sess.date; }
    }
  }
  return Object.values(map).filter((r) => findExercise(s, r.exId)).sort((a, b) => b.date - a.date);
}

// ---------- dados de exemplo ----------
export function seedDemo(base: AppState, now: number): AppState {
  const W = (name: string, items: [string, number, number, number, number?][]): Workout => ({
    id: uid(), name, items: items.map(([exId, sets, reps, kg, rest]) => ({ exId, sets, reps, kg, rest: rest ?? 90 })),
  });
  const workouts = [
    W('Treino A — Peito e tríceps', [['supino-reto-barra', 4, 10, 40], ['supino-inclinado-halteres', 3, 10, 16], ['crossover-polia-alta', 3, 12, 15, 60], ['triceps-pulley-corda', 3, 12, 20, 60], ['triceps-frances-halter', 3, 10, 14, 60]]),
    W('Treino B — Costas e bíceps', [['puxada-frontal-aberta', 4, 10, 45], ['remada-baixa-polia', 3, 10, 40], ['remada-unilateral-halter', 3, 10, 20], ['rosca-direta-barra', 3, 10, 20, 60], ['rosca-martelo', 3, 12, 12, 60]]),
    W('Treino C — Pernas e ombros', [['agachamento-livre-barra', 4, 8, 50, 120], ['leg-press-45', 4, 10, 120], ['cadeira-extensora', 3, 12, 35, 60], ['desenvolvimento-halteres', 3, 10, 14, 60], ['elevacao-lateral-halteres', 3, 12, 8, 45]]),
    W('Calistenia em casa', [['flexao-tradicional', 4, 15, 0, 60], ['barra-fixa-pronada', 4, 6, 0, 90], ['agachamento-livre', 4, 20, 0, 60], ['mergulho-paralelas', 3, 8, 0, 90]]),
  ];
  const sessions: Session[] = [];
  const cardio: Cardio[] = [];
  const today = startOfDay(now);
  const plan: Record<number, number> = { 1: 0, 2: 3, 3: 1, 5: 2 };
  for (let back = 56; back >= 2; back--) {
    const d = addDays(today, -back);
    const wd = new Date(d).getDay();
    if (!(wd in plan)) {
      if ((wd === 4 || wd === 6) && back % 3 === 0) {
        const [type, exId] = wd === 4 ? ['Esteira', 'esteira'] : ['Bike', 'bike'];
        cardio.push({ id: uid(), date: d + 18.5 * 3_600_000, type, exId, sec: (20 + (back % 4) * 5) * 60 });
      }
      continue;
    }
    if (back % 11 === 0) continue; // algumas faltas
    const w = workouts[plan[wd]];
    const prog = (56 - back) / 56;
    const sets: SetLog[] = [];
    for (const it of w.items) {
      const kg = it.kg ? Math.round((it.kg * (0.82 + prog * 0.26)) / 2.5) * 2.5 : 0;
      for (let i = 0; i < it.sets; i++) sets.push({ exId: it.exId, kg, reps: it.kg ? Math.max(6, it.reps - (i > 1 ? 1 : 0)) : Math.round(it.reps * (0.7 + prog * 0.4)), done: true });
    }
    const start = d + 7 * 3_600_000 + (back % 3) * 1_800_000;
    sessions.push({ id: uid(), workoutId: w.id, name: w.name, date: start, sec: (48 + (back % 5) * 6) * 60, sets, volume: volumeOf(sets) });
    if (wd === 5 && back % 2 === 0) cardio.push({ id: uid(), date: start + 4_000_000, type: 'Escada', exId: 'escada', sec: 15 * 60 });
  }
  return { ...base, workouts, sessions, cardio, restWeekdays: [0, 4, 6], demo: true };
}

// ---------- backup (exportar e importar os dados) ----------
export const BACKUP_APP = 'daily-maromba';
export const BACKUP_FORMAT = 1;
export type BackupSummary = { name: string; sessions: number; workouts: number; cardio: number; custom: number; exportedAt: number };

/** Gera o conteúdo do arquivo de backup (JSON legível). O treino em andamento e cronômetros não entram. */
export function makeBackup(s: AppState, now: number): string {
  const state: AppState = { ...s, active: null, rest: null, cardioTimer: null };
  return JSON.stringify({ app: BACKUP_APP, format: BACKUP_FORMAT, exportedAt: now, state }, null, 1);
}

/** Lê um arquivo de backup. Recusa arquivos de outros apps, formatos futuros e dados corrompidos. */
export function parseBackup(text: string, now = Date.now()): { ok: true; state: AppState; summary: BackupSummary } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'O arquivo não é um backup válido do Daily Maromba.' };
  }
  const b = raw as { app?: unknown; format?: unknown; exportedAt?: unknown; state?: unknown };
  if (!b || typeof b !== 'object' || b.app !== BACKUP_APP || typeof b.state !== 'object' || !b.state) {
    return { ok: false, error: 'O arquivo não é um backup válido do Daily Maromba.' };
  }
  if (typeof b.format !== 'number' || b.format > BACKUP_FORMAT) {
    return { ok: false, error: 'Este backup foi feito por uma versão mais nova do app. Atualize o app e tente de novo.' };
  }
  const st = hydrate(JSON.stringify(b.state), now);
  const lists: (keyof AppState)[] = ['workouts', 'sessions', 'cardio', 'custom', 'restWeekdays', 'restDates'];
  if (!st.name || lists.some((k) => !Array.isArray(st[k]))) {
    return { ok: false, error: 'O backup está incompleto ou corrompido.' };
  }
  const state: AppState = { ...st, active: null, rest: null, cardioTimer: null };
  return {
    ok: true,
    state,
    summary: { name: state.name, sessions: state.sessions.length, workouts: state.workouts.length, cardio: state.cardio.length, custom: state.custom.length, exportedAt: typeof b.exportedAt === 'number' ? b.exportedAt : 0 },
  };
}

/** Nome do arquivo: daily-maromba-backup-AAAA-MM-DD.json */
export const backupFileName = (now: number) => `daily-maromba-backup-${dkey(now)}.json`;
