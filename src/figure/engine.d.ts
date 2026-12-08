export type FigureInput = { id?: string; name: string; tpl: string; gear: string; pk?: string[]; sk?: string[] };
/** Capa: posição final + posição inicial em transparência + trajetória do movimento. */
export function render(ex: FigureInput): string;
/** Um quadro da animação: k = 0 (posição inicial) até 1 (posição final). */
export function frame(ex: FigureInput, k: number): string;
export const TPL: Record<string, unknown>;
