/// <reference types="jest" />
import { EXERCISES, GROUPS } from '@/data/catalog';
import { frame, render } from '@/figure/engine';
import {
  addDays, AppState, blankState, dayState, dkey, evolutionPct, filterExercises, emptyFilter, finishActive, hydrate, makeCustomExercise,
  missedYesterday, personalRecords, planReminders, seedDemo, startActive, startOfDay, streak, weeklyVolume,
} from '@/store/model';

// quarta-feira, 25/11/2026, 10h (horário local)
const NOW = new Date(2026, 10, 25, 10, 0, 0).getTime();
const at = (daysAgo: number, h = 8) => { const d = new Date(addDays(startOfDay(NOW), -daysAgo)); d.setHours(h); return d.getTime(); };

function base(over: Partial<AppState> = {}): AppState {
  return { ...blankState(at(30)), name: 'Ana', ...over };
}
const session = (date: number, kg = 40, exId = 'supino-reto-barra') => ({
  id: String(date), workoutId: 'w', name: 'A', date, sec: 3000, sets: [{ exId, kg, reps: 10, done: true }], volume: kg * 10,
});

describe('catálogo', () => {
  it('não tem ids nem nomes duplicados', () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const names = EXERCISES.map((e) => e.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });
  it('cada exercício tem os campos obrigatórios e grupos válidos', () => {
    const valid = new Set(GROUPS.map((g) => g.id));
    for (const e of EXERCISES) {
      expect(e.groups.every((g) => valid.has(g))).toBe(true);
      expect(e.start.length).toBeGreaterThan(10);
      expect(e.steps.length).toBeGreaterThanOrEqual(2);
      expect(e.err.length).toBeGreaterThan(0);
      expect(e.image).toBe(`${e.id}.webp`);
    }
  });
  it('tem Ombros e Antebraços', () => {
    expect(filterExercises(EXERCISES, { ...emptyFilter, group: 'ombros' }).length).toBeGreaterThanOrEqual(12);
    expect(filterExercises(EXERCISES, { ...emptyFilter, group: 'antebraco' }).length).toBeGreaterThanOrEqual(10);
  });
  it('todas as ilustrações são geradas sem valores inválidos', () => {
    for (const e of EXERCISES) {
      expect(render(e)).not.toMatch(/NaN|undefined/);
      expect(frame(e, 0.5)).not.toMatch(/NaN|undefined/);
    }
  });
  it('filtra por busca sem acento, local e calistenia', () => {
    expect(filterExercises(EXERCISES, { ...emptyFilter, q: 'triceps testa' }).map((e) => e.id)).toContain('triceps-testa-barra-w');
    expect(filterExercises(EXERCISES, { ...emptyFilter, loc: 'casa' }).every((e) => e.loc.includes('casa'))).toBe(true);
    expect(filterExercises(EXERCISES, { ...emptyFilter, group: 'calistenia' }).every((e) => e.gear === 'bw')).toBe(true);
  });
});

describe('adicionar exercício', () => {
  it('cria com nome e categoria e bloqueia duplicados (sem diferenciar acento/maiúscula)', () => {
    const s = base();
    const r = makeCustomExercise(s, { name: '  muscle-up ', group: 'dorsais', bodyweight: true, loc: 'ac', desc: '' });
    expect('exercise' in r && r.exercise.name).toBe('Muscle-up');
    expect(makeCustomExercise(s, { name: 'SUPINO reto com barra', group: 'peito', bodyweight: false, loc: 'a', desc: '' })).toEqual({ error: 'Já existe um exercício com esse nome no catálogo.' });
    expect(makeCustomExercise(s, { name: '  ', group: 'peito', bodyweight: false, loc: 'a', desc: '' })).toEqual({ error: 'Dê um nome ao exercício.' });
  });
});

describe('dias, sequência e "Cadê você?"', () => {
  it('classifica treinou / descanso / faltou', () => {
    const s = base({ restWeekdays: [0], sessions: [session(at(1))] });
    expect(dayState(s, at(1), NOW)).toBe('done');
    expect(dayState(s, at(3), NOW)).toBe('rest'); // domingo 22/11
    expect(dayState(s, at(2), NOW)).toBe('miss');
    expect(dayState(s, NOW, NOW)).toBe('fut');
  });
  it('dias de descanso não quebram a sequência', () => {
    const s = base({ restWeekdays: [0], sessions: [session(at(1)), session(at(2)), session(at(4))] });
    expect(streak(s, NOW)).toBe(3); // ter, seg, (dom descanso), sáb
  });
  it('avisa só quando ontem era dia de treino sem treino', () => {
    expect(missedYesterday(base({ restWeekdays: [0] }), NOW)).toBe(true);
    expect(missedYesterday(base({ restWeekdays: [0, 2] }), NOW)).toBe(false); // ontem foi terça
    expect(missedYesterday(base({ restDates: [dkey(at(1))] }), NOW)).toBe(false);
    expect(missedYesterday(base({ sessions: [session(at(1))] }), NOW)).toBe(false);
  });
  it('agenda lembretes só em dias de treino sem treino, no horário escolhido', () => {
    const s = base({ restWeekdays: [0], notifyHour: 20 });
    const times = planReminders(s, NOW, 7);
    expect(times.map((t) => new Date(t).getDay())).toEqual([3, 4, 5, 6, 1, 2]); // qua..sáb, (dom não), seg, ter
    expect(times.every((t) => new Date(t).getHours() === 20)).toBe(true);
    const trained = base({ restWeekdays: [0], sessions: [session(at(0))] });
    expect(planReminders(trained, NOW, 1)).toEqual([]);
  });
});

describe('treino e relatórios', () => {
  it('conclui treino, calcula volume e detecta marca pessoal', () => {
    const w = { id: 'w', name: 'Treino A', items: [{ exId: 'supino-reto-barra', sets: 2, reps: 10, kg: 50, rest: 90 }] };
    let s = base({ sessions: [session(at(7), 45)] });
    s = { ...s, active: startActive(w, NOW - 1800_000) };
    expect(finishActive(s, NOW)).toBeNull(); // nenhuma série feita
    s.active!.sets[0].done = true;
    const r = finishActive(s, NOW)!;
    expect(r.session.volume).toBe(500);
    expect(r.session.sec).toBe(1800);
    expect(r.prs).toEqual([{ exId: 'supino-reto-barra', kg: 50 }]);
    expect(r.state.active).toBeNull();
    const pr = personalRecords(r.state).find((x) => x.exId === 'supino-reto-barra')!;
    expect([pr.first, pr.best]).toEqual([45, 50]);
  });
  it('dados de exemplo mostram evolução positiva', () => {
    const s = seedDemo(base(), NOW);
    expect(s.sessions.length).toBeGreaterThan(20);
    expect(evolutionPct(weeklyVolume(s, NOW))).toBeGreaterThan(0);
    expect(missedYesterday(s, NOW)).toBe(true); // a demo deixa ontem sem treino para mostrar o aviso
  });
  it('estado salvo corrompido não derruba o app', () => {
    expect(hydrate('{oops').name).toBe('');
    expect(hydrate(JSON.stringify({ name: 'Ana' })).restWeekdays).toEqual([0]);
  });
});
