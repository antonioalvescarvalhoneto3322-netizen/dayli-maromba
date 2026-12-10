import { memo, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, View, ViewStyle, StyleProp } from 'react-native';
import { parse, SvgAst } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import type { Exercise } from '@/data/catalog';
import { useColors, useIsDark, Colors } from '@/ui/theme';
import { frame, meta, render } from './engine';
import { framePos, FramePos, stillPos } from './timing';

type Ast = ReturnType<typeof parse>;
const FILL = { width: '100%', height: '100%' };

/** Guarda os desenhos já prontos (SVG já convertido em componentes), descartando os usados há mais tempo.
 * Assim a animação só monta cada quadro na primeira volta; nas seguintes, só troca o quadro. */
class Recent<V> {
  private m = new Map<string, V>();
  constructor(private max: number) {}
  get(k: string) {
    const v = this.m.get(k);
    if (v !== undefined) { this.m.delete(k); this.m.set(k, v); }
    return v;
  }
  set(k: string, v: V) {
    this.m.set(k, v);
    if (this.m.size > this.max) this.m.delete(this.m.keys().next().value as string);
  }
}
const covers = new Recent<Ast>(420);
const frames = new Recent<Ast>(360);

/** Troca var(--nome) pelas cores do tema (o motor gera SVG com variáveis CSS). */
export function paint(svg: string, c: Colors) {
  return svg.replace(/var\(--([a-z0-9-]+)\)/g, (_, n: string) => (c as Record<string, string>)[n] ?? '#888');
}

const exKey = (ex: Exercise, dark: boolean) => `${ex.id}|${ex.tpl}|${ex.gear}|${dark ? 'd' : 'l'}`;

function coverAst(ex: Exercise, c: Colors, dark: boolean) {
  const key = exKey(ex, dark);
  let a = covers.get(key);
  if (a === undefined) {
    a = parse(paint(render(ex), c));
    covers.set(key, a);
  }
  return a;
}

function frameAst(ex: Exercise, p: FramePos, c: Colors, dark: boolean) {
  const key = `${exKey(ex, dark)}|${p.key}`;
  let a = frames.get(key);
  if (a === undefined) {
    a = parse(paint(frame(ex, p.k, { hold: p.hold }), c));
    frames.set(key, a);
  }
  return a;
}

/** Capa do exercício: posição inicial em transparência, posição final e trajetória.
 * O rótulo acessível fica neste View (o SVG interno não leva atributos ARIA; ver engine.js). */
export const FigureCover = memo(function FigureCover({ ex, size, style }: { ex: Exercise; size?: number; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const dark = useIsDark();
  return (
    <View style={[{ aspectRatio: 1, width: size ?? '100%', backgroundColor: c['fig-bg'], overflow: 'hidden' }, style]} accessible accessibilityRole="image" accessibilityLabel={`Ilustração: ${ex.name}`}>
      <SvgAst ast={coverAst(ex, c, dark)} override={FILL} />
    </View>
  );
});

/** Animação em loop, no ritmo de cada exercício (ver timing.ts): vai e volta, segura (isométricos) ou ciclo
 * contínuo (cardio). Para quando a tela sai de foco ou o app vai para o fundo, e respeita "reduzir movimento". */
export function FigureAnimated({ ex, style }: { ex: Exercise; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const dark = useIsDark();
  const focused = useIsFocused();
  const m = meta(ex);
  const [reduce, setReduce] = useState(false);
  const [awake, setAwake] = useState(AppState.currentState !== 'background');
  const [pos, setPos] = useState<FramePos>(() => stillPos(m));

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (alive) setReduce(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { alive = false; sub.remove(); };
  }, []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setAwake(st === 'active'));
    return () => sub.remove();
  }, []);

  const playing = !reduce && focused && awake;
  useEffect(() => {
    if (!playing) return;
    const motion = { cycle: m.cycle, hold: m.hold, period: m.period };
    const t0 = Date.now();
    let last = '';
    let raf = 0;
    const tick = () => {
      const p = framePos(motion, ((Date.now() - t0) % motion.period) / motion.period);
      if (p.key !== last) { last = p.key; setPos(p); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, ex.id, m.cycle, m.hold, m.period]);

  const shown = reduce ? stillPos(m) : pos;
  return (
    <View style={[{ aspectRatio: 1, width: '100%', backgroundColor: c['fig-bg'] }, style]} accessible accessibilityRole="image" accessibilityLabel={`Animação: ${ex.name}`}>
      <SvgAst ast={frameAst(ex, shown, c, dark)} override={FILL} />
    </View>
  );
}
