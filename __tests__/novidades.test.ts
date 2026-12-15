/// <reference types="jest" />
/* Testes dos exercícios novos, da seção de Cardio (só cronômetro), do relatório de cardio e das animações. */
import { EXERCISES, isCardio } from '@/data/catalog';
import { frame, meta } from '@/figure/engine';
import { CYCLE_STEPS, framePos, STEPS, stillPos } from '@/figure/timing';
import {
  ActiveSession, activeOrder, addDays, addToWorkout, AppState, blankState, cardioExId, cardioReport, emptyFilter, filterExercises, finishActive,
  findExercise, fmtDuration, makeCustomExercise, resetSessionCardio, seedDemo, startActive, startOfDay, toggleSessionCardio, weekStart, Workout,
} from '@/store/model';

const NOW = new Date(2026, 11, 9, 10, 0, 0).getTime(); // quarta-feira, 9/12/2026
const base = (over: Partial<AppState> = {}): AppState => ({ ...blankState(addDays(NOW, -60)), name: 'Ana', ...over });
const ex = (id: string) => {
  const e = EXERCISES.find((x) => x.id === id);
  if (!e) throw new Error('não existe: ' + id);
  return e;
};
const search = (q: string, group: typeof emptyFilter.group = 'todos') => filterExercises(EXERCISES, { ...emptyFilter, q, group }).map((e) => e.id);

describe('exercícios que faltavam', () => {
  it('Costas: puxada alta na máquina, remada na máquina e cavalinho com barra e com halter', () => {
    const costas = search('', 'costas');
    for (const id of ['puxada-alta-maquina', 'remada-maquina', 'remada-cavalinho', 'remada-cavalinho-halter']) expect(costas).toContain(id);
    expect(ex('remada-cavalinho').name).toBe('Remada cavalinho com barra (T-bar)');
    expect(ex('remada-cavalinho-halter').gear).toBe('db');
  });
  it('Peito: voador (crucifixo na máquina)', () => {
    expect(search('', 'peito')).toContain('voador-maquina');
    expect(ex('voador-maquina').name).toBe('Voador (crucifixo na máquina)');
  });
  it('Bíceps: a rosca na polia agora se chama rosca saco (mesmo id, para não perder o histórico)', () => {
    expect(ex('rosca-cabo').name).toBe('Rosca saco (na polia)');
    expect(ex('rosca-cabo').gear).toBe('cb');
  });
  it('Abdômen: elevação de pernas no banco inclinado e o contrário (abdominal no banco declinado)', () => {
    const abs = search('', 'abdomen');
    expect(abs).toEqual(expect.arrayContaining(['elevacao-pernas-banco-inclinado', 'abdominal-banco-declinado']));
    // inclinado: cabeça no alto (tronco apontando para cima); declinado: cabeça embaixo no início
    expect(ex('elevacao-pernas-banco-inclinado').tpl).toBe('leg_raise_incline');
    expect(ex('abdominal-banco-declinado').tpl).toBe('situp_decline');
  });
  it('acha pelo jeito que a pessoa fala, em qualquer ordem e sem acento', () => {
    expect(search('remada maquina')).toEqual(expect.arrayContaining(['remada-maquina', 'remada-articulada']));
    expect(search('cavalinho com barra')[0]).toBe('remada-cavalinho');
    expect(search('cavalinho halter')).toContain('remada-cavalinho-halter');
    expect(search('rosca saco')).toEqual(['rosca-cabo']);
    expect(search('rosca polia')).toContain('rosca-cabo');
    expect(search('voador')[0]).toBe('voador-maquina');
    expect(search('crucifixo maquina')).toContain('voador-maquina');
    expect(search('puxada alta')).toContain('puxada-alta-maquina');
  });
  it('quem tem as palavras no nome vem antes de quem só tem no equipamento', () => {
    const r = search('polia');
    const firstEquipOnly = r.findIndex((id) => !ex(id).name.toLowerCase().includes('polia'));
    const lastInName = r.map((id) => ex(id).name.toLowerCase().includes('polia')).lastIndexOf(true);
    expect(firstEquipOnly === -1 || lastInName < firstEquipOnly).toBe(true);
  });
});

describe('seção de Cardio', () => {
  it('tem Escada, Esteira e Bike, só com cronômetro (sem carga)', () => {
    const cardio = search('', 'cardio');
    expect(cardio).toEqual(expect.arrayContaining(['escada', 'esteira', 'bike', 'correr-parado']));
    for (const id of cardio) {
      expect(isCardio(ex(id))).toBe(true);
      expect(ex(id).gear).toBe('cd');
      expect(ex(id).cal).toBe(false);
    }
  });
  it('no treino, cardio entra sem séries, repetições, carga nem descanso', () => {
    let w: Workout = { id: 'w', name: 'Treino A', items: [] };
    w = addToWorkout(addToWorkout(w, ex('supino-reto-barra')), ex('esteira'));
    expect(w.items[1]).toEqual({ exId: 'esteira', sets: 0, reps: 0, kg: 0, rest: 0, cardio: true });
    const a = startActive(w, NOW);
    expect(a.sets.every((x) => x.exId === 'supino-reto-barra')).toBe(true);
    expect(a.cardio).toEqual([{ exId: 'esteira', acc: 0, run: null }]);
    expect(a.rest.esteira).toBeUndefined();
    expect(activeOrder(a)).toEqual(['supino-reto-barra', 'esteira']);
  });
  it('cronômetro do cardio no treino: liga, pausa, soma e só um aparelho roda por vez', () => {
    const w: Workout = { id: 'w', name: 'Cardio', items: [] };
    let a = startActive(addToWorkout(addToWorkout(w, ex('esteira')), ex('bike')), NOW);
    a = toggleSessionCardio(a, 'esteira', NOW);
    a = toggleSessionCardio(a, 'esteira', NOW + 60_000); // pausa: 60 s
    a = toggleSessionCardio(a, 'esteira', NOW + 120_000);
    a = toggleSessionCardio(a, 'bike', NOW + 150_000); // ligar a bike pausa a esteira (+30 s)
    expect(a.cardio).toEqual([{ exId: 'esteira', acc: 90, run: null }, { exId: 'bike', acc: 0, run: NOW + 150_000 }]);
    expect(resetSessionCardio(a, 'esteira').cardio![0]).toEqual({ exId: 'esteira', acc: 0, run: null });
  });
  it('concluir treino só de cardio salva a sessão e o tempo no relatório de cardio', () => {
    const w: Workout = { id: 'w', name: 'Cardio', items: [] };
    let s = base();
    s = { ...s, active: startActive(addToWorkout(w, ex('escada')), NOW) };
    expect(finishActive(s, NOW + 60_000)).toBeNull(); // nada marcado
    s = { ...s, active: toggleSessionCardio(s.active!, 'escada', NOW) };
    const r = finishActive(s, NOW + 20 * 60_000)!;
    expect(r.cardio).toEqual([expect.objectContaining({ exId: 'escada', type: 'Escada', sec: 1200, date: NOW })]);
    expect(r.session.cardio).toEqual([{ exId: 'escada', sec: 1200 }]);
    expect(r.state.cardio).toHaveLength(1);
    expect(r.state.active).toBeNull();
  });
  it('treino em andamento salvo por versão antiga (sem cardio) continua funcionando', () => {
    const w: Workout = { id: 'w', name: 'A', items: [{ exId: 'supino-reto-barra', sets: 1, reps: 10, kg: 40, rest: 90 }] };
    const old: ActiveSession = { ...startActive(w, NOW) };
    delete old.cardio;
    delete old.order;
    old.sets[0].done = true;
    expect(activeOrder(old)).toEqual(['supino-reto-barra']);
    const r = finishActive({ ...base(), active: old }, NOW + 60_000)!;
    expect(r.session.volume).toBe(400);
    expect(r.cardio).toEqual([]);
  });
  it('cardio criado pela pessoa também é só cronômetro', () => {
    const r = makeCustomExercise(base(), { name: 'Elíptico', group: 'cardio', bodyweight: false, loc: 'a', desc: '' });
    if (!('exercise' in r)) throw new Error(r.error);
    expect(r.exercise).toMatchObject({ group: 'cardio', gear: 'cd', tpl: 'jog', cal: false });
    expect(addToWorkout({ id: 'w', name: 'A', items: [] }, r.exercise).items[0].cardio).toBe(true);
  });
});

describe('relatório de cardio', () => {
  const ws = weekStart(NOW);
  const rec = (date: number, type: string, min: number, exId?: string) => ({ id: type + date, date, type, sec: min * 60, ...(exId ? { exId } : {}) });
  it('soma por aparelho, junta "Bicicleta" antiga com "Bike" e compara com a semana passada', () => {
    const s = base({
      cardio: [
        rec(ws + 3_600_000, 'Esteira', 30, 'esteira'), rec(addDays(ws, 1) + 3_600_000, 'Bike', 20, 'bike'),
        rec(addDays(ws, -3), 'Bicicleta', 25), rec(addDays(ws, -5), 'Escada', 15),
        rec(addDays(ws, -100), 'Esteira', 99, 'esteira'), // fora das 8 semanas
      ],
    });
    const r = cardioReport(s, NOW);
    expect(r.totalSec).toBe((30 + 20 + 25 + 15) * 60);
    expect(r.count).toBe(4);
    expect(r.weekSec).toBe(50 * 60);
    expect(r.prevWeekSec).toBe(40 * 60);
    expect(r.longest).toBe(30 * 60);
    expect(r.byType.map((t) => [t.name, t.sec / 60, t.count])).toEqual([['Bike', 45, 2], ['Esteira', 30, 1], ['Escada', 15, 1]]);
    expect(r.recent[0].name).toBe('Bike');
    expect(cardioExId(s, { type: 'Bicicleta' })).toBe('bike');
    expect(cardioExId(s, { type: 'Corrida' })).toBeUndefined();
  });
  it('sem cardio: tudo zerado, sem quebrar', () => {
    expect(cardioReport(base(), NOW)).toMatchObject({ totalSec: 0, count: 0, weekSec: 0, longest: 0, byType: [], recent: [] });
  });
  it('dados de exemplo trazem os três aparelhos', () => {
    const r = cardioReport(seedDemo(base(), startOfDay(NOW) + 10 * 3_600_000), NOW);
    expect(r.byType.map((t) => t.exId).sort()).toEqual(['bike', 'escada', 'esteira']);
  });
  it('duração por extenso', () => {
    expect([fmtDuration(45), fmtDuration(12 * 60), fmtDuration(65 * 60), fmtDuration(0)]).toEqual(['45 s', '12 min', '1 h 05 min', '0 s']);
  });
});

describe('animações', () => {
  it('todos os exercícios se mexem (nenhum fica parado) e os de ciclo emendam sem pulo', () => {
    for (const e of EXERCISES) {
      const m = meta(e);
      if (m.cycle) {
        expect(frame(e, 0)).not.toBe(frame(e, 0.5));
        expect(frame(e, 0)).toBe(frame(e, 1)); // fim da volta = começo
      } else {
        expect([e.id, frame(e, 0) !== frame(e, 1)]).toEqual([e.id, true]);
      }
    }
  });
  it('cardio anda em ciclo contínuo e isométricos seguram a posição com cronômetro', () => {
    for (const id of ['esteira', 'bike', 'escada', 'farmers-walk', 'mountain-climber']) expect(meta(ex(id)).cycle).toBe(true);
    for (const id of ['prancha', 'agachamento-isometrico-parede', 'suspensao-barra', 'pinca-anilhas', 'panturrilha-isometrica', 'rosca-isometrica-elastico']) {
      expect(meta(ex(id)).hold).toBe(true);
      expect(frame(ex(id), 1, { hold: 0.5 })).not.toBe(frame(ex(id), 1));
    }
  });
  it('quadros novos sem valores inválidos, inclusive no meio da sustentação', () => {
    for (const id of ['puxada-alta-maquina', 'remada-maquina', 'remada-cavalinho-halter', 'voador-maquina', 'elevacao-pernas-banco-inclinado', 'abdominal-banco-declinado', 'esteira', 'bike', 'escada']) {
      for (const k of [0, 0.13, 0.5, 0.77, 1]) expect(frame(ex(id), k, { hold: 0.4 })).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
  it('cardio criado pela pessoa ganha animação genérica', () => {
    const r = makeCustomExercise(base(), { name: 'Corda', group: 'cardio', bodyweight: false, loc: 'c', desc: '' });
    if (!('exercise' in r)) throw new Error(r.error);
    expect(meta(r.exercise).cycle).toBe(true);
    expect(frame(r.exercise, 0.25)).not.toBe(frame(r.exercise, 0.75));
  });
  it('tempo: vai e volta, segura e ciclo, com poucos quadros distintos (que ficam guardados)', () => {
    const normal = { cycle: false, hold: false, period: 3400 };
    const keys = new Set<string>();
    const ks: number[] = [];
    for (let i = 0; i < 400; i++) { const p = framePos(normal, i / 400); keys.add(p.key); ks.push(p.k); }
    expect(Math.max(...ks)).toBe(1);
    expect(Math.min(...ks)).toBe(0);
    expect(keys.size).toBeLessThanOrEqual(STEPS + 1);
    expect(framePos(normal, 0.38).k).toBe(1); // segura no fim
    expect(framePos(normal, 0.95).k).toBe(0); // segura no início
    const hold = { cycle: false, hold: true, period: 4600 };
    expect(framePos(hold, 0.5)).toMatchObject({ k: 1, hold: 0.5 });
    expect(framePos(hold, 0.1).hold).toBeNull();
    const cyc = { cycle: true, hold: false, period: 1000 };
    const ck = new Set<string>();
    for (let i = 0; i < 1000; i++) ck.add(framePos(cyc, i / 1000).key);
    expect(ck.size).toBe(CYCLE_STEPS);
    expect(framePos(cyc, 1.25)).toEqual(framePos(cyc, 0.25));
    expect(stillPos(cyc).k).toBe(0.25);
    expect(stillPos(normal).k).toBe(1);
  });
  it('catálogo continua consistente', () => {
    expect(EXERCISES.length).toBe(184);
    expect(findExercise(base(), 'remada-cavalinho')).toBeDefined();
  });
});
