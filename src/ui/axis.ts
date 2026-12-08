/** Marcas do eixo Y de um gráfico de barras com valores inteiros (kg, minutos).
 * Passo "redondo" (1, 2 ou 5 × 10ⁿ), nunca menor que 1, para que os rótulos não se repitam
 * depois de arredondados. Sem valores positivos, devolve [] (o gráfico mostra o estado vazio). */
export function axisTicks(max: number): number[] {
  if (!(max > 0) || !Number.isFinite(max)) return [];
  const raw = max / 2;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  const step = Math.max(1, (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p);
  const top = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let t = 0; t <= top + 1e-9; t += step) ticks.push(Math.round(t));
  return ticks;
}
