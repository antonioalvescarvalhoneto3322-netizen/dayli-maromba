import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, View, ViewStyle, StyleProp } from 'react-native';
import { SvgXml } from 'react-native-svg';
import type { Exercise } from '@/data/catalog';
import { useColors, useIsDark, Colors } from '@/ui/theme';
import { frame, render } from './engine';

const cache = new Map<string, string>();

/** Troca var(--nome) pelas cores do tema (o motor gera SVG com variáveis CSS). */
export function paint(svg: string, c: Colors) {
  return svg.replace(/var\(--([a-z0-9-]+)\)/g, (_, n: string) => (c as Record<string, string>)[n] ?? '#888');
}

function coverXml(ex: Exercise, c: Colors, dark: boolean) {
  const key = `${ex.id}|${ex.tpl}|${ex.gear}|${dark ? 'd' : 'l'}`;
  let s = cache.get(key);
  if (!s) {
    s = paint(render(ex), c);
    cache.set(key, s);
  }
  return s;
}

/** Capa do exercício: posição inicial em transparência, posição final e trajetória.
 * O rótulo acessível fica neste View (o SVG interno não leva atributos ARIA; ver engine.js). */
export const FigureCover = memo(function FigureCover({ ex, size, style }: { ex: Exercise; size?: number; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const dark = useIsDark();
  const xml = coverXml(ex, c, dark);
  return (
    <View style={[{ aspectRatio: 1, width: size ?? '100%', backgroundColor: c['fig-bg'], overflow: 'hidden' }, style]} accessible accessibilityRole="image" accessibilityLabel={`Ilustração: ${ex.name}`}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
});

/** Animação em loop: sobe 40% do tempo, segura 10%, desce 40%, segura 10%. */
export function FigureAnimated({ ex, style }: { ex: Exercise; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const [k, setK] = useState(1);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
  }, []);
  useEffect(() => {
    if (reduce) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const ph = ((Date.now() - t0) % 3200) / 3200;
      setK(ph < 0.4 ? ph / 0.4 : ph < 0.5 ? 1 : ph < 0.9 ? 1 - (ph - 0.5) / 0.4 : 0);
    }, 40);
    return () => clearInterval(id);
  }, [reduce, ex.id]);
  const shown = reduce ? 1 : k;
  const xml = useMemo(() => paint(frame(ex, shown), c), [ex, shown, c]);
  return (
    <View style={[{ aspectRatio: 1, width: '100%', backgroundColor: c['fig-bg'] }, style]} accessible accessibilityRole="image" accessibilityLabel={`Animação: ${ex.name}`}>
      <SvgXml xml={xml} width="100%" height="100%" />
    </View>
  );
}
