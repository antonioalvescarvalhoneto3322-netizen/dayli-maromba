import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dshort, fmtTime, uid } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Ring } from '@/ui/charts';
import { Btn, Card, Chip, Row, Screen, Seg, T } from '@/ui/components';

const CARDIO = ['Esteira', 'Bicicleta', 'Corrida', 'Elíptico', 'Corda', 'Escada', 'Caminhada', 'Outro'];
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
  const { s, update, toast } = useStore();
  const ct = s.cardioTimer ?? { type: 'Esteira', acc: 0, run: null };
  const now = useNow(500, !!ct.run);
  const el = ct.acc + (ct.run ? (now - ct.run) / 1000 : 0);
  const recent = [...s.cardio].sort((a, b) => b.date - a.date).slice(0, 6);
  const set = (x: typeof ct) => update((p) => ({ ...p, cardioTimer: x }));
  const toggle = () => {
    const t = Date.now();
    set(ct.run ? { ...ct, acc: ct.acc + (t - ct.run) / 1000, run: null } : { ...ct, run: t });
  };
  const save = () => {
    const sec = Math.round(ct.acc + (ct.run ? (Date.now() - ct.run) / 1000 : 0));
    if (sec < 1) return;
    update((p) => ({ ...p, cardio: [...p.cardio, { id: uid(), date: Date.now(), type: ct.type, sec }], cardioTimer: { type: ct.type, acc: 0, run: null } }));
    toast('Cardio salvo nos relatórios');
  };
  return (<>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {CARDIO.map((t) => <Chip key={t} label={t} on={ct.type === t} onPress={() => set({ ...ct, type: t })} />)}
    </ScrollView>
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 16 }}>
      <T v="eyebrow">{`Cardio · ${ct.type}`}</T>
      <T v="h1" style={{ fontSize: 76, lineHeight: 80, fontVariant: ['tabular-nums'] }}>{fmtTime(el)}</T>
      <Row style={{ justifyContent: 'center' }}>
        <Btn title={ct.run ? 'Pausar' : el ? 'Continuar' : 'Iniciar'} icon={ct.run ? 'pause' : 'play'} kind="primary" style={{ minWidth: 130 }} onPress={toggle} />
        {el ? <Btn title="Salvar" kind="ghost" onPress={save} /> : null}
        {el ? <Btn title="Zerar" kind="ghost" onPress={() => set({ type: ct.type, acc: 0, run: null })} /> : null}
      </Row>
    </Card>
    <Card>
      <T v="semi">Últimas sessões de cardio</T>
      {recent.length ? recent.map((r) => (
        <Row key={r.id} style={{ justifyContent: 'space-between' }}><T v="small">{`${r.type} · ${dshort(r.date)}`}</T><T v="small">{fmtTime(r.sec)}</T></Row>
      )) : <T v="smallMuted">Nenhuma ainda.</T>}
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
