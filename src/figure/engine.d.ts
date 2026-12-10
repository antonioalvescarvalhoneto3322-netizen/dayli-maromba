export type FigureInput = { id?: string; name: string; tpl: string; gear: string; pk?: string[]; sk?: string[] };
/** Capa: posição final + posição inicial em transparência + trajetória do movimento. */
export function render(ex: FigureInput): string;
/** Um quadro da animação: k = 0 (posição inicial) até 1 (posição final); nos movimentos em ciclo, o momento da volta.
 * hold (0 a 1) desenha o cronômetro de sustentação dos exercícios isométricos. */
export function frame(ex: FigureInput, k: number, opts?: { hold?: number | null }): string;
/** Como animar o exercício: ciclo contínuo, isométrico (segura) ou vai e volta; duração de uma volta em ms. */
export function meta(ex: FigureInput): { cycle: boolean; hold: boolean; period: number };
export const TPL: Record<string, unknown>;
