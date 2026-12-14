import { memo, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, View, ViewStyle, StyleProp } from 'react-native';
import { Image } from 'expo-image';
import { parse, SvgAst } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import type { Exercise } from '@/data/catalog';
import { useColors, useIsDark, Colors } from '@/ui/theme';
import { frame, meta, render } from './engine';
import { EX3D } from './ex3d.generated';
import { framePos, FramePos, stillPos } from './timing';

type Ast = ReturnType<typeof parse>;
const FILL = { width: '100%', height: '100%' };

/** Ilustração 3D pré-renderizada (tools/figura3d): a do próprio exercício ou, para um exercício criado pela pessoa,
 * a genérica do grupo. Sem ela, o app usa o desenho 2D do motor (engine.js). */
export function art3d(ex: Pick<Exercise, 'id' | 'group' | 'gear' | 'custom'>) {
  if (EX3D[ex.id]) return EX3D[ex.id];
  if (!ex.custom) return undefined;
  const gear = ex.gear === 'cd' ? 'cd' : ex.gear === 'bw' ? 'bw' : 'db';
  return EX3D[`_custom-${ex.group}-${gear}`];
}

/** Guarda os desenhos 2D já prontos (SVG já convertido em componentes), descartando os usados há mais tempo.
 * Assim a animação 2D só monta cada quadro na primeira volta; nas seguintes, só troca o quadro. */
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

type FigProps = { ex: Exercise; size?: number; style?: StyleProp<ViewStyle> };

/** Diagrama 2D: posição inicial em transparência, posição final e trajetória do movimento.
 * O rótulo acessível fica neste View (o SVG interno não leva atributos ARIA; ver engine.js). */
export const FigureDiagram = memo(function FigureDiagram({ ex, size, style }: FigProps) {
  const c = useColors();
  const dark = useIsDark();
  return (
    <View style={[{ aspectRatio: 1, width: size ?? '100%', backgroundColor: c['fig-bg'], overflow: 'hidden' }, style]} accessible accessibilityRole="image" accessibilityLabel={`Início e fim: ${ex.name}`}>
      <SvgAst ast={coverAst(ex, c, dark)} override={FILL} />
    </View>
  );
});

/** Capa do exercício nas listas: a ilustração 3D (posição final) ou, sem ela, o diagrama 2D. */
export const FigureCover = memo(function FigureCover({ ex, size, style }: FigProps) {
  const c = useColors();
  const art = art3d(ex);
  if (!art) return <FigureDiagram ex={ex} size={size} style={style} />;
  return (
    <View style={[{ aspectRatio: 1, width: size ?? '100%', backgroundColor: c['fig-bg'], overflow: 'hidden' }, style]} accessible accessibilityRole="image" accessibilityLabel={`Ilustração: ${ex.name}`}>
      <Image source={art.cover} style={FILL} contentFit="cover" cachePolicy="memory" />
    </View>
  );
});

/** Animação em loop do exercício.
 * - Com ilustração 3D: WebP animado (o ritmo de timing.ts já vem gravado nos quadros).
 * - Sem ela: o desenho 2D, quadro a quadro, no ritmo de cada exercício (vai e volta, segura ou ciclo contínuo).
 * Para quando a tela sai de foco ou o app vai para o fundo, e respeita "reduzir movimento" (mostra a posição final). */
export function FigureAnimated({ ex, style }: { ex: Exercise; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const dark = useIsDark();
  const focused = useIsFocused();
  const art = art3d(ex);
  const m = meta(ex);
  const [reduce, setReduce] = useState(false);
  const [awake, setAwake] = useState(AppState.currentState !== 'background');
  const [pos, setPos] = useState<FramePos>(() => stillPos(m));
  const img = useRef<Image>(null);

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
  // 3D: pausa e retoma o WebP animado (startAnimating/stopAnimating existem só no Android e no iOS)
  useEffect(() => {
    if (!art) return;
    const v = img.current;
    (playing ? v?.startAnimating?.() : v?.stopAnimating?.())?.catch?.(() => {});
  }, [playing, art]);
  // 2D: troca o quadro no ritmo do exercício
  useEffect(() => {
    if (!playing || art) return;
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
  }, [playing, art, ex.id, m.cycle, m.hold, m.period]);

  const box = [{ aspectRatio: 1, width: '100%' as const, backgroundColor: c['fig-bg'], overflow: 'hidden' as const }, style];
  if (art) {
    return (
      <View style={box} accessible accessibilityRole="image" accessibilityLabel={`Animação: ${ex.name}`}>
        {reduce
          ? <Image source={art.cover} style={FILL} contentFit="cover" />
          : <Image ref={img} source={art.anim} style={FILL} contentFit="cover" autoplay={playing} />}
      </View>
    );
  }
  const shown = reduce ? stillPos(m) : pos;
  return (
    <View style={box} accessible accessibilityRole="image" accessibilityLabel={`Animação: ${ex.name}`}>
      <SvgAst ast={frameAst(ex, shown, c, dark)} override={FILL} />
    </View>
  );
}
