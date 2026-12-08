/// <reference types="jest" />
/* Testes das funções adicionadas para a versão de publicação: backup, evolução por semanas completas,
 * limite do nome de exercício e categoria Abdômen. */
import { EXERCISES } from '@/data/catalog';
import {
  addDays, AppState, backupFileName, blankState, completeWeeksEvolution, emptyFilter, EXERCISE_NAME_MAX, filterExercises, makeBackup,
  makeCustomExercise, parseBackup, seedDemo, startActive, startOfDay, weekStart,
} from '@/store/model';

const NOW = new Date(2026, 10, 25, 10, 0, 0).getTime(); // quarta-feira
const base = (over: Partial<AppState> = {}): AppState => ({ ...blankState(NOW), name: 'Ana', ...over });

describe('backup', () => {
  it('exporta e importa sem perder treinos, histórico, cardio, exercícios criados e ajustes', () => {
    const s = { ...seedDemo(base(), NOW), notifyHour: 19, weeklyGoal: 5 };
    const custom = makeCustomExercise(s, { name: 'Muscle-up', group: 'dorsais', bodyweight: true, loc: 'ac', desc: '' });
    if (!('exercise' in custom)) throw new Error(custom.error);
    const full = { ...s, custom: [custom.exercise] };
    const r = parseBackup(makeBackup(full, NOW), NOW);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.sessions).toEqual(full.sessions);
    expect(r.state.workouts).toEqual(full.workouts);
    expect(r.state.cardio).toEqual(full.cardio);
    expect(r.state.custom).toEqual(full.custom);
    expect([r.state.name, r.state.notifyHour, r.state.weeklyGoal, r.state.restWeekdays]).toEqual(['Ana', 19, 5, full.restWeekdays]);
    expect(r.summary).toMatchObject({ name: 'Ana', sessions: full.sessions.length, workouts: full.workouts.length, custom: 1, exportedAt: NOW });
  });
  it('não leva treino em andamento nem cronômetros (estado temporário)', () => {
    const s = seedDemo(base(), NOW);
    const withActive = { ...s, active: startActive(s.workouts[0], NOW), rest: { total: 90, end: NOW + 90_000 }, cardioTimer: { type: 'Esteira', acc: 10, run: NOW } };
    const r = parseBackup(makeBackup(withActive, NOW), NOW);
    expect(r.ok && [r.state.active, r.state.rest, r.state.cardioTimer]).toEqual([null, null, null]);
  });
  it.each([
    ['texto qualquer', 'O arquivo não é um backup válido do Daily Maromba.'],
    ['{}', 'O arquivo não é um backup válido do Daily Maromba.'],
    [JSON.stringify({ app: 'outro-app', format: 1, state: {} }), 'O arquivo não é um backup válido do Daily Maromba.'],
    [JSON.stringify({ app: 'daily-maromba', format: 99, state: { name: 'A' } }), 'Este backup foi feito por uma versão mais nova do app. Atualize o app e tente de novo.'],
    [JSON.stringify({ app: 'daily-maromba', format: 1, state: { name: 'A', sessions: 'x' } }), 'O backup está incompleto ou corrompido.'],
    [JSON.stringify({ app: 'daily-maromba', format: 1, state: { sessions: [] } }), 'O backup está incompleto ou corrompido.'],
  ])('recusa arquivo inválido: %s', (text, error) => {
    expect(parseBackup(text, NOW)).toEqual({ ok: false, error });
  });
  it('nome do arquivo tem a data', () => {
    expect(backupFileName(NOW)).toBe('daily-maromba-backup-2026-11-25.json');
  });
});

describe('evolução por semanas completas', () => {
  const ws = weekStart(NOW);
  const sess = (date: number, volume: number) => ({ id: String(date), workoutId: 'w', name: 'A', date, sec: 60, sets: [], volume });
  it('ignora a semana atual (incompleta), que antes puxava o resultado para baixo', () => {
    const sessions = [];
    for (let w = 1; w <= 8; w++) sessions.push(sess(addDays(ws, -7 * w) + 3_600_000, 1000)); // 8 semanas completas iguais
    sessions.push(sess(startOfDay(NOW) + 3_600_000, 100)); // semana atual começou fraca
    expect(completeWeeksEvolution(base({ sessions }), NOW)).toBe(0);
  });
  it('mede o crescimento entre as 4 últimas semanas completas e as 4 anteriores', () => {
    const sessions = [];
    for (let w = 1; w <= 8; w++) sessions.push(sess(addDays(ws, -7 * w) + 3_600_000, w <= 4 ? 1100 : 1000));
    expect(completeWeeksEvolution(base({ sessions }), NOW)).toBe(10);
  });
  it('sem base de comparação devolve null', () => {
    expect(completeWeeksEvolution(base(), NOW)).toBeNull();
  });
});

describe('nome de exercício criado', () => {
  it('aceita até o limite e recusa acima, sem cortar, informando o tamanho', () => {
    const s = base();
    const ok = makeCustomExercise(s, { name: 'A'.repeat(EXERCISE_NAME_MAX), group: 'abdomen', bodyweight: true, loc: 'c', desc: '' });
    expect('exercise' in ok && ok.exercise.name.length).toBe(EXERCISE_NAME_MAX);
    expect(makeCustomExercise(s, { name: 'B'.repeat(80), group: 'abdomen', bodyweight: true, loc: 'c', desc: '' }))
      .toEqual({ error: `O nome pode ter no máximo ${EXERCISE_NAME_MAX} caracteres (agora tem 80).` });
  });
});

describe('categoria Abdômen', () => {
  it('tem exercícios próprios no catálogo e deixou de ser "em breve"', () => {
    const abs = filterExercises(EXERCISES, { ...emptyFilter, group: 'abdomen' });
    expect(abs.length).toBeGreaterThanOrEqual(8);
    expect(abs.every((e) => e.pk.includes('abs'))).toBe(true);
  });
});
