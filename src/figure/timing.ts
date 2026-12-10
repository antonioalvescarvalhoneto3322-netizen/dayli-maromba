/* Tempo da animação dos exercícios: converte o instante de uma volta (0 a 1) na posição do movimento.
 * Puro (sem React), para poder ser testado. As posições são arredondadas em poucos passos, assim os
 * quadros se repetem a cada volta e podem ficar guardados (Figure.tsx não redesenha o mesmo quadro). */

export type Motion = { cycle: boolean; hold: boolean; period: number };
/** k: posição do movimento (0 = início, 1 = fim; no ciclo, o momento da volta). hold: quanto da sustentação já passou. */
export type FramePos = { k: number; hold: number | null; key: string };

export const STEPS = 30; // posições entre o início e o fim do movimento
export const CYCLE_STEPS = 32; // quadros por volta nos movimentos em ciclo (cardio, caminhada)
export const HOLD_STEPS = 24; // passos do cronômetro de sustentação

function pos(k: number, hold: number | null): FramePos {
  const kq = Math.round(Math.max(0, Math.min(1, k)) * STEPS) / STEPS;
  const hq = hold == null ? null : Math.round(Math.max(0, Math.min(1, hold)) * HOLD_STEPS) / HOLD_STEPS;
  return { k: kq, hold: hq, key: `${kq}|${hq ?? '-'}` };
}

/** Posição do movimento no instante ph (fração da volta).
 * - Ciclo: anda sem parar.
 * - Isométrico: entra na posição (18%), segura (64%, com o cronômetro enchendo) e sai (18%).
 * - Vai e volta: fase de esforço (32%), segura no fim (12%), volta mais devagar (44%), segura no início (12%). */
export function framePos(m: Motion, ph: number): FramePos {
  const p = ph - Math.floor(ph);
  if (m.cycle) {
    const i = Math.floor(p * CYCLE_STEPS) % CYCLE_STEPS;
    return { k: i / CYCLE_STEPS, hold: null, key: `c${i}` };
  }
  if (m.hold) {
    if (p < 0.18) return pos(p / 0.18, null);
    if (p < 0.82) return pos(1, (p - 0.18) / 0.64);
    return pos(1 - (p - 0.82) / 0.18, null);
  }
  if (p < 0.32) return pos(p / 0.32, null);
  if (p < 0.44) return pos(1, null);
  if (p < 0.88) return pos(1 - (p - 0.44) / 0.44, null);
  return pos(0, null);
}

/** Quadro parado (para quem ativou "reduzir movimento" no celular): a posição final, ou o meio da passada. */
export function stillPos(m: Motion): FramePos {
  return m.cycle ? { k: 0.25, hold: null, key: 'c8' } : pos(1, null);
}
