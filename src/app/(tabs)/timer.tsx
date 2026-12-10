import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { isCardio } from '@/data/catalog';
import { allExercises, cardioName, dshort, fmtTime } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { CARDIO_EXTRA, CardioClock, useCardioTimer } from '@/ui/cardio';
import { Ring } from '@/ui/charts';
import { Btn, Card, Chip, Row, Screen, Seg, T } from '@/ui/components';

const PRESETS = [30, 45, 60, 90, 120, 180];

export default function Timer() {
  const [mode, setMode] = useState<'cardio' | 'rest'>('cardio');
  return (
    <Screen>
      <View><T v="eyebrow">Cronômetros</T><T v="h1">Timer</T></View>
      <Seg options={[['cardio', 'Cardio'], ['rest', 'Descanso']]} value={mode} onChange={setMode} />
      {mode === 'cardio' ? <CardioTimer /> : <RestTimer />}
    </Screen>
  );
}

function CardioTimer() {
  const { s } = useStore();
  const { ct, exId, choose } = useCardioTimer();
  // aparelhos de cardio do catálogo (Esteira, Bike, Escada e os criados pela pessoa) e, depois, outros tipos
  const machines = useMemo(() => allExercises(s).filter((e) => isCardio(e)), [s.custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const recent = [...s.cardio].sort((a, b) => b.date - a.date).slice(0, 6);
  return (<>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {machines.map((e) => <Chip key={e.id} label={e.name} on={exId === e.id} onPress={() => choose(e.name, e.id)} />)}
      {CARDIO_EXTRA.map((t) => <Chip key={t} label={t} on={!exId && ct.type === t} onPress={() => choose(t)} />)}
    </ScrollView>
    <CardioClock />
    <Card>
      <T v="semi">Últimas sessões de cardio</T>
      {recent.length ? recent.map((r) => (
        <Row key={r.id} style={{ justifyContent: 'space-between' }}><T v="small">{`${cardioName(s, r)} · ${dshort(r.date)}`}</T><T v="small">{fmtTime(r.sec)}</T></Row>
      )) : <T v="smallMuted">Nenhuma ainda.</T>}
      <T v="smallMuted">O resumo completo fica em Relatórios → Cardio.</T>
    </Card>
  </>);
}

function RestTimer() {
  const { s, startRest, stopRest, addRest } = useStore();
  const [preset, setPreset] = useState(90);
  const now = useNow(250, !!s.rest);
  const r = s.rest;
  const total = r ? r.total : preset;
  const left = r ? Math.max(0, (r.end - now) / 1000) : total;
  return (<>
    <Row wrap gap={8}>
      {PRESETS.map((p) => <Chip key={p} label={p < 60 ? `${p} s` : `${p / 60} min`.replace('1.5', '1,5')} on={preset === p} onPress={() => setPreset(p)} />)}
    </Row>
    <Card style={{ alignItems: 'center', paddingVertical: 24, gap: 18 }}>
      <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute' }}><Ring frac={left / total} /></View>
        <T v="h1" style={{ fontSize: 60, lineHeight: 64, fontVariant: ['tabular-nums'] }}>{fmtTime(left)}</T>
        <T v="smallMuted">descanso</T>
      </View>
      <Row style={{ justifyContent: 'center' }}>
        {r ? (<>
          <Btn title="+15 s" kind="ghost" onPress={() => addRest(15)} />
          <Btn title="Parar" kind="primary" onPress={stopRest} />
        </>) : <Btn title="Iniciar descanso" icon="play" kind="primary" style={{ minWidth: 160 }} onPress={() => startRest(preset)} />}
      </Row>
    </Card>
    <T v="smallMuted">Durante o treino, o descanso começa sozinho quando você marca uma série como feita. Com o app em segundo plano, o celular avisa quando o descanso acabar.</T>
  </>);
}
