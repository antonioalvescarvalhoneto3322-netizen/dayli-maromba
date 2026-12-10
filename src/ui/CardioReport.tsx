import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { FigureCover } from '@/figure/Figure';
import { cardioReport, count, dshort, findExercise, fmtDuration, fmtTime, plural, weeklyCardioMin } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { WeekBars } from './charts';
import { Card, Row, Stat, T } from './components';
import { Icon } from './icons';
import { fonts, useColors } from './theme';

/** Relatório só de cardio: quanto tempo foi feito, em cada aparelho, por semana e nas últimas sessões. */
export function CardioReportView() {
  const { s } = useStore();
  const c = useColors();
  const now = useNow(60_000);
  const rep = useMemo(() => cardioReport(s, now), [s.cardio, s.custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const weeks = useMemo(() => weeklyCardioMin(s, now), [s.cardio]); // eslint-disable-line react-hooks/exhaustive-deps
  const max = Math.max(1, ...rep.byType.map((t) => t.sec));
  const min = (sec: number) => Math.round(sec / 60);

  let headline: string, text: string;
  if (!s.cardio.length) {
    headline = `${s.name}, seu cardio aparece aqui.`;
    text = 'Marque o tempo da Esteira, da Bike ou da Escada: no Catálogo (em Cardio), dentro de um treino ou na aba Timer.';
  } else if (!rep.count) {
    headline = 'Nenhum cardio nas últimas 8 semanas.';
    text = `O último foi em ${dshort(rep.recent[0].date)}. Bora voltar?`;
  } else {
    headline = `${fmtDuration(rep.totalSec)} de cardio`;
    const diff = rep.weekSec - rep.prevWeekSec;
    const week = !rep.weekSec ? 'Nesta semana ainda não teve cardio.'
      : `Nesta semana: ${fmtDuration(rep.weekSec)}` + (!rep.prevWeekSec ? '.' : diff > 0 ? `, ${fmtDuration(diff)} a mais que na semana passada.` : diff < 0 ? `, ${fmtDuration(-diff)} a menos que na semana passada.` : ', igual à semana passada.');
    text = `Em ${count(rep.count, 'sessão', 'sessões')} nas últimas 8 semanas. ${week}`;
  }

  return (<>
    <View style={{ backgroundColor: c.accent, borderRadius: 14, padding: 16, gap: 8 }}>
      <Text style={{ fontFamily: fonts.semi, fontSize: 12, letterSpacing: 1, color: c.accentInk, opacity: 0.8 }}>CARDIO</Text>
      <Text style={{ fontFamily: fonts.display, fontSize: 30, lineHeight: 32, color: c.accentInk }}>{headline}</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: c.accentInk }}>{text}</Text>
    </View>

    <Row style={{ alignItems: 'stretch' }}>
      <Stat value={min(rep.weekSec)} label={`${plural(min(rep.weekSec), 'minuto', 'minutos')} nesta semana`} />
      <Stat value={rep.count} label={`${plural(rep.count, 'sessão', 'sessões')} em 8 semanas`} />
      <Stat value={min(rep.longest)} label={`${plural(min(rep.longest), 'minuto', 'minutos')} na maior sessão`} />
    </Row>

    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T v="semi">Por aparelho</T><T v="smallMuted">8 semanas</T></Row>
      {rep.byType.length ? rep.byType.map((t, i) => {
        const e = t.exId ? findExercise(s, t.exId) : undefined;
        return (
          <View key={t.key} style={{ gap: 6, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            <Row>
              <View style={{ width: 42, height: 42, borderRadius: 9, overflow: 'hidden', backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {e ? <FigureCover ex={e} /> : <Icon name="timer" size={20} color={c.muted} />}
              </View>
              <View style={{ flex: 1 }}>
                <T v="semi" numberOfLines={1}>{t.name}</T>
                <T v="smallMuted">{`${count(t.count, 'sessão', 'sessões')} · última em ${dshort(t.last)}`}</T>
              </View>
              <Text style={{ fontFamily: fonts.display, fontSize: 22, color: c.ink, fontVariant: ['tabular-nums'] }}>{fmtDuration(t.sec)}</Text>
            </Row>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface2, overflow: 'hidden' }} accessible accessibilityLabel={`${t.name}: ${fmtDuration(t.sec)}`}>
              <View style={{ height: 6, width: `${Math.max(4, (100 * t.sec) / max)}%`, backgroundColor: c.accent, borderRadius: 3 }} />
            </View>
          </View>
        );
      }) : <T v="smallMuted">Nenhum cardio registrado nas últimas 8 semanas.</T>}
    </Card>

    <Card>
      <Row style={{ justifyContent: 'space-between' }}><T v="semi">Cardio por semana</T><T v="smallMuted">minutos</T></Row>
      <WeekBars data={weeks} unit="min" fmt={(v) => String(Math.round(v))} emptyText="Nenhum cardio registrado nas últimas 8 semanas." />
    </Card>

    <Card>
      <T v="semi">Últimas sessões</T>
      {rep.recent.length ? rep.recent.map((r) => (
        <Row key={r.id} style={{ justifyContent: 'space-between' }}>
          <T v="small" style={{ flex: 1 }}>{`${r.name} · ${dshort(r.date)}`}</T>
          <T v="semi">{fmtTime(r.sec)}</T>
        </Row>
      )) : <T v="smallMuted">Nenhuma ainda.</T>}
    </Card>
  </>);
}
