/// <reference types="jest" />
/* Testes das correções do relatório de QA (8 falhas + 2 suspeitas).
 * Cada bloco descreve o defeito original e verifica o comportamento esperado. */
import { isValidElement, ReactElement } from 'react';
import { parse } from 'react-native-svg';
import { EXERCISES } from '@/data/catalog';
import { frame, render } from '@/figure/engine';
import {
  addDays, addSet, AppState, averagePerWeek, blankState, count, fmtDec1, finishActive, hydrate, patchSet, plural, removeSet, setInWorkout,
  startActive, startOfDay, toggleInWorkout, toggleSetDone, validateWorkoutName, volumeOf, Workout, WORKOUT_NAME_MAX,
} from '@/store/model';
import { RestNotifier } from '@/store/restNotifier';
import { axisTicks } from '@/ui/axis';

// quarta-feira, 25/11/2026, 10h (horário local)
const NOW = new Date(2026, 10, 25, 10, 0, 0).getTime();
const at = (daysAgo: number, h = 8) => { const d = new Date(addDays(startOfDay(NOW), -daysAgo)); d.setHours(h); return d.getTime(); };
const session = (date: number, kg = 40) => ({ id: String(date), workoutId: 'w', name: 'A', date, sec: 3000, sets: [{ exId: 'supino-reto-barra', kg, reps: 10, done: true }], volume: kg * 10 });
const base = (over: Partial<AppState> = {}): AppState => ({ ...blankState(NOW), name: 'Ana', ...over });
const supino = EXERCISES.find((e) => e.id === 'supino-reto-barra')!;
const rosca = EXERCISES.find((e) => e.id === 'rosca-direta-barra')!;

// ---------------------------------------------------------------------------------------------
describe('Falha 1 — atributo ARIA inválido nas figuras', () => {
  /** Junta os nomes de todas as props que o SvgXml repassaria aos elementos (o mesmo parse que ele usa). */
  function propNames(xml: string): Set<string> {
    const names = new Set<string>();
    const ast = parse(xml);
    if (!ast) throw new Error('SVG inválido');
    Object.keys(ast.props).forEach((k) => names.add(k));
    const walk = (node: unknown) => {
      if (Array.isArray(node)) { node.forEach(walk); return; }
      if (!isValidElement(node)) return;
      const props = (node as ReactElement<Record<string, unknown>>).props;
      Object.keys(props).forEach((k) => k !== 'children' && names.add(k));
      walk(props.children);
    };
    walk(ast.children);
    return names;
  }

  it('nenhuma capa nem quadro de animação gera props aria-*/ariaLabel (inválidas no DOM)', () => {
    for (const e of EXERCISES) {
      for (const xml of [render(e), frame(e, 0), frame(e, 1)]) {
        const bad = [...propNames(xml)].filter((n) => /^aria/i.test(n));
        expect({ id: e.id, bad }).toEqual({ id: e.id, bad: [] });
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------
describe('Falha 2 — frequência média por semana', () => {
  it('sem histórico devolve null (a tela mostra "sem treinos ainda", não 0,0)', () => {
    expect(averagePerWeek(base({ created: at(60) }), NOW)).toBeNull();
  });
  it('1 treino nesta semana de quem começou agora não pode dar 0,0', () => {
    const s = base({ created: at(0), sessions: [session(at(0))] });
    expect(averagePerWeek(s, NOW)).toBe(1);
    expect(fmtDec1(averagePerWeek(s, NOW)!)).toBe('1,0');
  });
  it('conta a semana atual e divide só pelas semanas desde o início do uso', () => {
    // usuário há 3 semanas (semana atual incluída), 3 treinos → 1,0 por semana
    const s = base({ created: at(15), sessions: [session(at(15)), session(at(8)), session(at(1))] });
    expect(averagePerWeek(s, NOW)).toBeCloseTo(1, 5);
  });
  it('respeita o período de 8 semanas do relatório', () => {
    // usuário antigo: 2 treinos dentro do período e 5 antes dele (não contam)
    const old = [70, 72, 74, 76, 78].map((d) => session(at(d)));
    const s = base({ created: at(200), sessions: [...old, session(at(1)), session(at(2))] });
    expect(averagePerWeek(s, NOW)).toBeCloseTo(2 / 8, 5);
    // só treinos antigos: 0 no período, valor coerente (0,0), não NaN
    expect(averagePerWeek(base({ created: at(200), sessions: old }), NOW)).toBe(0);
  });
  it('dois treinos no mesmo dia contam como 1 dia de treino', () => {
    const s = base({ created: at(0), sessions: [session(at(0, 7)), session(at(0, 18))] });
    expect(averagePerWeek(s, NOW)).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
describe('Falha 3 — singular e plural', () => {
  it.each([
    [0, 'exercício', 'exercícios', '0 exercícios'],
    [1, 'exercício', 'exercícios', '1 exercício'],
    [2, 'exercício', 'exercícios', '2 exercícios'],
    [1, 'série', 'séries', '1 série'],
    [3, 'série', 'séries', '3 séries'],
    [1, 'treino', 'treinos', '1 treino'],
    [2, 'treino', 'treinos', '2 treinos'],
  ])('count(%d) → "%s"', (n, one, many, expected) => {
    expect(count(n, one, many)).toBe(expected);
  });
  it('médias decimais: abaixo de 2 é singular ("1,5 treino"), a partir de 2 é plural', () => {
    expect(plural(1.5, 'treino', 'treinos')).toBe('treino');
    expect(plural(0.4, 'treino', 'treinos')).toBe('treino');
    expect(plural(2, 'treino', 'treinos')).toBe('treinos');
    expect(plural(0, 'dia', 'dias')).toBe('dias');
  });
});

// ---------------------------------------------------------------------------------------------
describe('Falhas 4 e 5 — nome do treino', () => {
  it('não aceita nome vazio nem só espaços, com mensagem clara (nada de trocar por "Treino")', () => {
    expect(validateWorkoutName('')).toEqual({ ok: false, error: 'Dê um nome ao treino.' });
    expect(validateWorkoutName('    ')).toEqual({ ok: false, error: 'Dê um nome ao treino.' });
  });
  it('aceita exatamente o limite e recusa acima dele, informando o tamanho (sem cortar)', () => {
    expect(validateWorkoutName('A'.repeat(WORKOUT_NAME_MAX))).toEqual({ ok: true, name: 'A'.repeat(WORKOUT_NAME_MAX) });
    const r41 = validateWorkoutName('A'.repeat(WORKOUT_NAME_MAX + 1));
    expect(r41.ok).toBe(false);
    const r126 = validateWorkoutName('X'.repeat(126));
    expect(r126).toEqual({ ok: false, error: `O nome pode ter no máximo ${WORKOUT_NAME_MAX} caracteres (agora tem 126).` });
  });
  it('só remove espaços das pontas; o conteúdo digitado é preservado', () => {
    expect(validateWorkoutName('  Treino de pernas  ')).toEqual({ ok: true, name: 'Treino de pernas' });
  });
});

// ---------------------------------------------------------------------------------------------
describe('Falha 6 — tocar de novo no exercício do catálogo (modo escolher)', () => {
  const w: Workout = { id: 'w', name: 'A', items: [] };
  it('primeiro toque adiciona, segundo toque remove (comportamento previsível)', () => {
    const t1 = toggleInWorkout(w, supino);
    expect(t1.added).toBe(true);
    expect(t1.workout.items.map((i) => i.exId)).toEqual(['supino-reto-barra']);
    const t2 = toggleInWorkout(t1.workout, supino);
    expect(t2.added).toBe(false);
    expect(t2.workout.items).toEqual([]);
  });
  it('operações repetidas (toques rápidos) nunca duplicam nem falham', () => {
    let x = setInWorkout(w, supino, true);
    x = setInWorkout(x, supino, true);
    x = setInWorkout(x, rosca, true);
    expect(x.items.map((i) => i.exId)).toEqual(['supino-reto-barra', 'rosca-direta-barra']);
    x = setInWorkout(x, supino, false);
    x = setInWorkout(x, supino, false);
    expect(x.items.map((i) => i.exId)).toEqual(['rosca-direta-barra']);
  });
});

// ---------------------------------------------------------------------------------------------
describe('Falha 7 — eixo do gráfico', () => {
  const kfmt = (v: number) => (v >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)));
  it('sem histórico não há eixo (estado vazio), nada de "1, 1, 0"', () => {
    expect(axisTicks(0)).toEqual([]);
    expect(axisTicks(NaN)).toEqual([]);
  });
  it('valor 1 gera 0 e 1 (antes: 0; 0,5→"1"; 1 = rótulo repetido)', () => {
    expect(axisTicks(1)).toEqual([0, 1]);
  });
  it('para qualquer máximo, os rótulos formatados são únicos e cobrem o maior valor', () => {
    const maxes = [1, 2, 3, 5, 7, 12, 35, 99, 180, 450, 999, 1000, 1500, 2400, 3870, 9999, 17000, 42000, 123456];
    for (const m of maxes) {
      const t = axisTicks(m);
      const labels = t.map(kfmt);
      expect({ m, unique: new Set(labels).size === labels.length }).toEqual({ m, unique: true });
      expect(t[0]).toBe(0);
      expect(t[t.length - 1]).toBeGreaterThanOrEqual(m);
      expect(t.every((v) => Number.isInteger(v))).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------------------------
const w3: Workout = { id: 'w', name: 'A', items: [{ exId: 'supino-reto-barra', sets: 3, reps: 10, kg: 0, rest: 60 }, { exId: 'rosca-direta-barra', sets: 1, reps: 12, kg: 20, rest: 45 }] };

describe('Falha 8 — desmarcar série cancela o descanso que ela iniciou', () => {
  it('marcar inicia o descanso do exercício; desmarcar a mesma série manda parar', () => {
    const a = startActive(w3, NOW);
    const id = a.sets[0].id;
    const on = toggleSetDone(a, id, null);
    expect(on.active.sets[0].done).toBe(true);
    expect(on.rest).toEqual({ kind: 'start', seconds: 60, source: id });
    const rest = { total: 60, end: NOW + 60_000, source: id };
    const off = toggleSetDone(on.active, id, rest);
    expect(off.active.sets[0].done).toBe(false);
    expect(off.rest).toEqual({ kind: 'stop' });
  });
  it('desmarcar outra série não mexe no descanso iniciado pela série atual', () => {
    let a = startActive(w3, NOW);
    const [s1, s2] = a.sets;
    a = toggleSetDone(a, s1.id, null).active;
    const rest = { total: 60, end: NOW + 60_000, source: s2.id };
    a = toggleSetDone(a, s2.id, null).active;
    expect(toggleSetDone(a, s1.id, rest).rest).toBeNull();
  });
  it('remover a série que iniciou o descanso também o cancela', () => {
    const a = startActive(w3, NOW);
    const id = a.sets[1].id;
    expect(removeSet(a, id, { total: 60, end: NOW, source: id }).rest).toEqual({ kind: 'stop' });
    expect(removeSet(a, id, { total: 60, end: NOW, source: 'outra' }).rest).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------
describe('Suspeita 1 — séries identificadas por id (incluir, remover, editar em posições diferentes)', () => {
  function threeSets() {
    let a = startActive(w3, NOW);
    const [A, B, C] = a.sets;
    a = patchSet(a, A.id, { kg: 10 });
    a = patchSet(a, B.id, { kg: 20 });
    a = patchSet(a, C.id, { kg: 30 });
    return { a, A, B, C };
  }
  it('remover a série do meio mantém cada valor com sua própria série (bug: tela mostrava 20 no lugar de 30)', () => {
    const { a, A, C, B } = threeSets();
    const r = removeSet(a, B.id, null).active;
    const supinoSets = r.sets.filter((x) => x.exId === 'supino-reto-barra');
    expect(supinoSets.map((x) => [x.id, x.kg])).toEqual([[A.id, 10], [C.id, 30]]);
  });
  it('editar depois de remover altera só a série certa', () => {
    const { a, B, C, A } = threeSets();
    let r = removeSet(a, B.id, null).active;
    r = patchSet(r, C.id, { kg: 35, reps: 8 });
    expect(r.sets.find((x) => x.id === C.id)).toMatchObject({ kg: 35, reps: 8 });
    expect(r.sets.find((x) => x.id === A.id)).toMatchObject({ kg: 10, reps: 10 });
  });
  it('remover a primeira e a última também preserva as demais', () => {
    const { a, A, B, C } = threeSets();
    expect(removeSet(a, A.id, null).active.sets.filter((x) => x.exId === 'supino-reto-barra').map((x) => x.kg)).toEqual([20, 30]);
    expect(removeSet(a, C.id, null).active.sets.filter((x) => x.exId === 'supino-reto-barra').map((x) => x.kg)).toEqual([10, 20]);
    expect(B.id).not.toBe(A.id);
  });
  it('adicionar série entra depois da última do mesmo exercício, copia os valores e tem id novo', () => {
    const { a, C } = threeSets();
    const r = addSet(a, 'supino-reto-barra');
    const sup = r.sets.filter((x) => x.exId === 'supino-reto-barra');
    expect(sup.map((x) => x.kg)).toEqual([10, 20, 30, 30]);
    expect(r.sets[3].exId).toBe('supino-reto-barra'); // antes da rosca, que vem depois
    expect(r.sets[4].exId).toBe('rosca-direta-barra');
    expect(new Set(r.sets.map((x) => x.id)).size).toBe(r.sets.length);
    expect(sup[3].id).not.toBe(C.id);
  });
  it('volume, histórico e marcas usam os valores certos depois de remover do meio', () => {
    const { a, B, C } = threeSets();
    let r = removeSet(a, B.id, null).active;
    r = toggleSetDone(r, C.id, null).active;
    expect(volumeOf(r.sets)).toBe(300); // 30 kg × 10
    const fin = finishActive({ ...base(), active: r }, NOW + 60_000)!;
    expect(fin.session.volume).toBe(300);
    expect(fin.prs).toEqual([{ exId: 'supino-reto-barra', kg: 30 }]);
    expect(fin.session.sets.every((x) => !('id' in x))).toBe(true); // histórico salvo sem campos internos
  });
  it('treino em andamento salvo por versão anterior (sem ids) ganha ids ao abrir o app', () => {
    const legacy = { ...base(), active: { workoutId: 'w', name: 'A', start: NOW, rest: {}, sets: [{ exId: 'x', kg: 1, reps: 1, done: false }, { exId: 'x', kg: 2, reps: 1, done: true }] } };
    const h = hydrate(JSON.stringify(legacy), NOW);
    expect(h.active!.sets.every((x) => typeof x.id === 'string' && x.id.length > 0)).toBe(true);
    expect(new Set(h.active!.sets.map((x) => x.id)).size).toBe(2);
    expect(h.active!.sets.map((x) => x.kg)).toEqual([1, 2]);
  });
});

// ---------------------------------------------------------------------------------------------
describe('Suspeita 2 — notificação de descanso residual ao pular logo após iniciar', () => {
  /** Agendador falso: cada agendamento fica pendente até resolvermos manualmente (simula a demora real). */
  function fakeScheduler() {
    const pending: { seconds: number; resolve: (id: string) => void }[] = [];
    const cancelled: string[] = [];
    let n = 0;
    const schedule = (seconds: number) => new Promise<string | undefined>((resolve) => pending.push({ seconds, resolve: (id) => resolve(id) }));
    const cancel = (id?: string) => { if (id) cancelled.push(id); };
    const resolveNext = async () => { const p = pending.shift()!; p.resolve(`n${++n}`); await Promise.resolve(); await Promise.resolve(); };
    return { schedule, cancel, cancelled, resolveNext, pending };
  }

  it('cenário do bug: "Pular" antes de o agendamento terminar → a notificação criada depois é cancelada', async () => {
    const f = fakeScheduler();
    const rn = new RestNotifier(f.schedule, f.cancel);
    const started = rn.start(90);
    rn.stop(); // tocou em Pular imediatamente
    await f.resolveNext(); // só agora o sistema devolve o id
    expect(await started).toBeUndefined();
    expect(f.cancelled).toEqual(['n1']); // nada fica agendado
  });
  it('marcar séries seguidas: só a notificação do último descanso fica agendada', async () => {
    const f = fakeScheduler();
    const rn = new RestNotifier(f.schedule, f.cancel);
    const p1 = rn.start(60);
    const p2 = rn.start(90); // segunda série marcada antes do primeiro id chegar
    await f.resolveNext();
    await f.resolveNext();
    expect(await p1).toBeUndefined();
    expect(await p2).toBe('n2');
    expect(f.cancelled).toEqual(['n1']);
    rn.stop();
    expect(f.cancelled).toEqual(['n1', 'n2']);
  });
  it('fluxo normal: agenda, e pular depois cancela o id agendado', async () => {
    const f = fakeScheduler();
    const rn = new RestNotifier(f.schedule, f.cancel);
    const p = rn.start(30);
    await f.resolveNext();
    expect(await p).toBe('n1');
    expect(f.cancelled).toEqual([]);
    rn.stop();
    expect(f.cancelled).toEqual(['n1']);
  });
  it('depois de reabrir o app, pular cancela o id salvo no estado', () => {
    const f = fakeScheduler();
    const rn = new RestNotifier(f.schedule, f.cancel);
    rn.stop('salvo-antes');
    expect(f.cancelled).toEqual(['salvo-antes']);
  });
  it('falha ao agendar não quebra o cronômetro', async () => {
    const rn = new RestNotifier(() => Promise.reject(new Error('sem permissão')), () => {});
    await expect(rn.start(10)).resolves.toBeUndefined();
  });
});
