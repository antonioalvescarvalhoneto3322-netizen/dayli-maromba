import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polyline, Text as SvgText } from 'react-native-svg';
import { dshort, WeekPoint } from '@/store/model';
import { axisTicks } from './axis';
import { T } from './components';
import { fonts, useColors } from './theme';

/** Barras por semana (uma série só). A semana atual fica em destaque com o valor escrito.
 * Sem nenhum valor no período, mostra só a mensagem de estado vazio (sem eixo nem números fictícios). */
export function WeekBars({ data, unit, fmt, emptyText }: { data: WeekPoint[]; unit: string; fmt: (v: number, full?: boolean) => string; emptyText: string }) {
  const c = useColors();
  const [sel, setSel] = useState<number | null>(null);
  const W = 330, H = 150, pl = 34, pb = 20, pt = 18;
  const ticks = axisTicks(Math.max(0, ...data.map((d) => d.v)));
  const empty = ticks.length === 0;
  const nice = empty ? 1 : ticks[ticks.length - 1];
  const bw = (W - pl) / data.length;
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / nice);
  const shown = sel ?? data.length - 1;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ width: '100%', aspectRatio: W / H }}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
          {empty ? <Line x1={pl} x2={W} y1={H - pb} y2={H - pb} stroke={c.line} strokeWidth={1} /> : null}
          {ticks.map((t) => (
            <Line key={t} x1={pl} x2={W} y1={y(t)} y2={y(t)} stroke={c.line} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={'l' + t} x={pl - 6} y={y(t) + 4} fontSize={10} fill={c.muted} textAnchor="end" fontFamily={fonts.body}>{fmt(t)}</SvgText>
          ))}
          {data.map((d, i) => {
            const x = pl + i * bw + bw * 0.22, w = bw * 0.56, yy = y(d.v), h = H - pb - yy;
            const on = i === shown;
            const dt = new Date(d.start);
            return (
              <G key={d.start}>
                {h > 0 ? (
                  <Path d={`M${x} ${H - pb} V${yy + 4} Q${x} ${yy} ${x + 4} ${yy} H${x + w - 4} Q${x + w} ${yy} ${x + w} ${yy + 4} V${H - pb} Z`} fill={c.accent} opacity={on ? 1 : 0.5} />
                ) : null}
                <SvgText x={x + w / 2} y={H - 5} fontSize={10} fill={c.muted} textAnchor="middle" fontFamily={fonts.body}>{`${dt.getDate()}/${dt.getMonth() + 1}`}</SvgText>
                {on && d.v ? <SvgText x={x + w / 2} y={yy - 5} fontSize={11} fontWeight="700" fill={c.ink} textAnchor="middle" fontFamily={fonts.bold}>{fmt(d.v)}</SvgText> : null}
              </G>
            );
          })}
        </Svg>
        {empty ? (
          <View style={{ pointerEvents: 'none', position: 'absolute', left: 0, right: 0, top: 0, bottom: `${(pb / H) * 100}%`, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
            <T v="smallMuted" style={{ textAlign: 'center' }}>{emptyText}</T>
          </View>
        ) : null}
        {/* áreas de toque por barra */}
        <View style={{ position: 'absolute', left: `${(pl / W) * 100}%`, right: 0, top: 0, bottom: 0, flexDirection: 'row' }}>
          {data.map((d, i) => (
            <Pressable key={d.start} style={{ flex: 1 }} onPress={() => setSel(i)} accessibilityLabel={`Semana de ${dshort(d.start)}: ${fmt(d.v, true)} ${unit}`} />
          ))}
        </View>
      </View>
      {empty ? null : <T v="smallMuted">{`Semana de ${dshort(data[shown].start)}: ${fmt(data[shown].v, true)} ${unit}`}</T>}
    </View>
  );
}

export function Spark({ values }: { values: number[] }) {
  const c = useColors();
  if (values.length < 2) return null;
  const W = 90, H = 26, mn = Math.min(...values), mx = Math.max(...values), r = mx - mn || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 4) + 2, H - 3 - ((v - mn) / r) * (H - 6)]);
  const last = pts[pts.length - 1];
  return (
    <Svg width={W} height={H}>
      <Polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={c.accent} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={last[0]} cy={last[1]} r={3} fill={c.accent} />
    </Svg>
  );
}

export function Ring({ frac, size = 220 }: { frac: number; size?: number }) {
  const c = useColors();
  const r = 100, C2 = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox="0 0 220 220" style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={110} cy={110} r={r} fill="none" stroke={c.surface2} strokeWidth={12} />
      <Circle cx={110} cy={110} r={r} fill="none" stroke={c.accent} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${C2}`} strokeDashoffset={C2 * (1 - Math.max(0, Math.min(1, frac)))} />
    </Svg>
  );
}

