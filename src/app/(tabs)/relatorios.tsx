import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { FigureCover } from '@/figure/Figure';
import {
  addDays, dayState, dshort, completeWeeksEvolution, findExercise, fmtInt, fmtKg, personalRecords, streak, weekStart, weeklyCardioMin, weeklyFrequency, weeklyVolume, averagePerWeek, count, fmtDec1, plural,
} from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Spark, WeekBars } from '@/ui/charts';
import { Card, Row, Screen, T, Tag } from '@/ui/components';
import { Legend } from '@/ui/Legend';
import { fonts, useColors } from '@/ui/theme';

const WD = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

export default function Reports() {
  const { s } = useStore();
  const c = useColors();
  const now = useNow(60_000);
  const vol = useMemo(() => weeklyVolume(s, now), [s.sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const freq = useMemo(() => weeklyFrequency(s, now), [s.sessions]); // eslint-disable-line react-hooks/exhaustive-deps
  const cardio = useMemo(() => weeklyCardioMin(s, now), [s.cardio]); // eslint-disable-line react-hooks/exhaustive-deps
  const recs = useMemo(() => personalRecords(s), [s.sessions, s.custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = completeWeeksEvolution(s, now);
  const top = recs.filter((r) => r.best > r.first).sort((a, b) => (b.best - b.first) / b.first - (a.best - a.first) / a.first)[0];
  const topEx = top ? findExercise(s, top.exId) : undefined;
  const avg = averagePerWeek(s, now);
  const avgText = avg === null ? 'sem treinos ainda' : `média ${fmtDec1(avg)} ${plural(avg, 'treino', 'treinos')}/semana`;
  const thisWeek = freq[freq.length - 1].v;
  const st = streak(s, now);
  const ws = weekStart(now);
  const kfmt = (v: number, full?: boolean) => (full ? fmtInt(v) : v >= 1000 ? Math.round(v / 1000) + 'k' : String(Math.round(v)));

  let headline: string, text: string;
  if (!s.sessions.length) {
    headline = `${s.name}, seu relatório começa no primeiro treino.`;
    text = 'Registre um treino para ver sua evolução aqui.';
  } else if (pct === null) {
    headline = `Parabéns, ${s.name}! Você começou.`;
    text = `Você já registrou ${count(s.sessions.length, 'treino', 'treinos')}. Com 8 semanas de histórico, mostramos sua evolução de carga aqui.`;
  } else if (pct >= 0) {
    headline = `Parabéns, ${s.name}! Você evoluiu.`;
    text = `Você levantou ${pct}% a mais nas últimas 4 semanas completas do que nas 4 anteriores.` + (top && topEx ? ` Destaque: ${topEx.name} subiu de ${fmtKg(top.first)} para ${fmtKg(top.best)} kg.` : '');
  } else {
    headline = `Bora retomar, ${s.name}!`;
    text = `Nas últimas 4 semanas completas, sua carga total caiu ${Math.abs(pct)}% em relação às 4 anteriores. Constância vence intensidade.`;
  }

  return (
    <Screen>
      <View><T v="eyebrow">Últimas 8 semanas</T><T v="h1">Relatórios</T></View>
      {s.demo ? <Row><Tag label="Exemplo" tone="accent" /><T v="smallMuted" style={{ flex: 1 }}>Relatórios calculados com os dados de demonstração.</T></Row> : null}

      <View style={{ backgroundColor: c.accent, borderRadius: 14, padding: 16, gap: 8 }}>
        <Text style={{ fontFamily: fonts.semi, fontSize: 12, letterSpacing: 1, color: c.accentInk, opacity: 0.8 }}>EVOLUÇÃO</Text>
        <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 32, color: c.accentInk }}>{headline}</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: c.accentInk }}>{text}</Text>
      </View>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><T v="semi">Carga levantada por semana</T><T v="smallMuted">kg × repetições</T></Row>
        <WeekBars data={vol} unit="kg" fmt={kfmt} emptyText="Nenhuma carga registrada nas últimas 8 semanas." />
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><T v="semi">Frequência</T><T v="smallMuted">{avgText}</T></Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><T v="big">{thisWeek}</T><T v="smallMuted">{`${plural(thisWeek, 'treino', 'treinos')} nesta semana`}</T></View>
          <View style={{ flex: 1 }}><T v="big">{st}</T><T v="smallMuted">{`${plural(st, 'dia', 'dias')} de sequência`}</T></View>
          <View style={{ flex: 1 }}><T v="big">{s.sessions.length}</T><T v="smallMuted">{`${plural(s.sessions.length, 'treino', 'treinos')} no total`}</T></View>
        </Row>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <View style={{ width: 38 }} />
            {WD.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.medium, fontSize: 10, color: c.muted }}>{d}</Text>)}
          </View>
          {[7, 6, 5, 4, 3, 2, 1, 0].map((w) => {
            const a = addDays(ws, -7 * w);
            return (
              <View key={w} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
                <Text style={{ width: 38, fontFamily: fonts.body, fontSize: 10, color: c.muted }}>{`${new Date(a).getDate()}/${new Date(a).getMonth() + 1}`}</Text>
                {[...Array(7)].map((_, i) => {
                  const d = addDays(a, i);
                  const st = dayState(s, d, now);
                  return <View key={i} accessible accessibilityLabel={`${dshort(d)}: ${{ done: 'treinou', rest: 'descanso', miss: 'faltou', fut: 'sem registro' }[st]}`} style={{
                    flex: 1, aspectRatio: 1, borderRadius: 5,
                    backgroundColor: st === 'done' ? c.accent : st === 'rest' ? c.line : st === 'miss' ? c.badSoft : 'transparent',
                    borderWidth: st === 'miss' ? 1.5 : st === 'fut' ? 1 : 0, borderColor: st === 'miss' ? c.bad : c.line,
                  }} />;
                })}
              </View>
            );
          })}
        </View>
        <Legend />
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><T v="semi">Marcas pessoais (kg)</T><T v="smallMuted">maior carga por exercício</T></Row>
        {recs.length ? recs.slice(0, 15).map((r, i) => {
          const e = findExercise(s, r.exId)!;
          const d = r.best - r.first;
          return (
            <View key={r.exId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <View style={{ width: 42, borderRadius: 9, overflow: 'hidden' }}><FigureCover ex={e} /></View>
              <View style={{ flex: 1 }}>
                <T v="semi" numberOfLines={2}>{e.name}</T>
                <Text style={{ fontFamily: fonts.body, fontSize: 12.5, color: c.muted }}>
                  {dshort(r.date)}{d > 0 ? <Text style={{ color: c.good, fontFamily: fonts.semi }}>{`  +${fmtKg(d)} kg`}</Text> : null}{d > 0 ? ' desde o início' : ''}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 24, color: c.ink, fontVariant: ['tabular-nums'] }}>{fmtKg(r.best)}<Text style={{ fontFamily: fonts.body, fontSize: 12, color: c.muted }}> kg</Text></Text>
                <Spark values={r.hist} />
              </View>
            </View>
          );
        }) : <T v="smallMuted">Suas marcas aparecem aqui quando você registrar séries com carga.</T>}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}><T v="semi">Cardio por semana</T><T v="smallMuted">minutos</T></Row>
        <WeekBars data={cardio} unit="min" fmt={(v) => String(Math.round(v))} emptyText="Nenhum cardio registrado nas últimas 8 semanas." />
      </Card>
    </Screen>
  );
}
