import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { isCardio } from '@/data/catalog';
import { FigureAnimated, FigureDiagram } from '@/figure/Figure';
import { addToWorkout, count, findExercise, GROUP_NAME, uid } from '@/store/model';
import { useStore } from '@/store/store';
import { CardioFooter } from '@/ui/cardio';
import { Btn, Card, Confirm, ConfirmState, Footer, Row, Seg, Sheet, T, Tag, TopBar } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { useColors } from '@/ui/theme';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s, update, toast } = useStore();
  const c = useColors();
  const [mode, setMode] = useState<'anim' | 'still'>('anim');
  const [pick, setPick] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const e = findExercise(s, String(id));
  if (!e) {
    return (<View style={{ flex: 1, backgroundColor: c.bg }}><TopBar title="Exercício" onBack={() => router.back()} /><View style={{ padding: 16 }}><T v="muted">Este exercício não existe mais.</T></View></View>);
  }
  const locs = e.loc.map((l) => (l === 'academia' ? 'Academia' : 'Casa')).join(' e ');
  const cardio = isCardio(e);
  const addTo = (wid: string) => {
    const target = wid === 'new' ? { id: uid(), name: 'Novo treino', items: [] } : s.workouts.find((w) => w.id === wid);
    if (!target) return;
    const already = target.items.some((i) => i.exId === e.id);
    update((p) => {
      const workouts = wid === 'new' ? [...p.workouts, target] : p.workouts;
      return { ...p, workouts: workouts.map((w) => (w.id === target.id ? addToWorkout(w, e) : w)) };
    });
    setPick(false);
    toast(already ? `Já está em ${target.name}` : `Adicionado em ${target.name}`);
  };
  const remove = () => setConfirm({
    title: 'Excluir exercício?', text: 'Ele sai do catálogo e dos seus treinos. O histórico já registrado continua nos relatórios.', yes: 'Excluir',
    run: () => {
      update((p) => ({ ...p, custom: p.custom.filter((x) => x.id !== e.id), workouts: p.workouts.map((w) => ({ ...w, items: w.items.filter((i) => i.exId !== e.id) })) }));
      router.back();
    },
  });
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title={e.name} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 28 }}>
        <View style={{ borderRadius: 14, overflow: 'hidden' }}>{mode === 'anim' ? <FigureAnimated ex={e} /> : <FigureDiagram ex={e} />}</View>
        <Seg options={[['anim', 'Animação'], ['still', 'Início e fim']]} value={mode} onChange={setMode} />
        <T v="h1" style={{ fontSize: 30, lineHeight: 32 }}>{e.name}</T>
        <Row wrap gap={6}>
          {e.groups.filter((g) => GROUP_NAME[g]).map((g) => <Tag key={g} label={GROUP_NAME[g]} tone="accent" />)}
          <Tag label={locs} /><Tag label={e.diff} />{e.cal ? <Tag label="Calistenia" tone="good" /> : null}
        </Row>
        {cardio ? (
          <Card flat><T v="small">Cardio é só cronômetro: marque o tempo aqui embaixo (ou dentro do treino). O tempo aparece em Relatórios → Cardio.</T></Card>
        ) : null}
        <Card>
          <MRow color={c.muscle} label={cardio ? 'Trabalha' : 'Principal'} value={e.prim} bold />
          <MRow color={c.muscle2} label={cardio ? 'Músculos' : 'Secundários'} value={e.sec} />
          <MRow color={c['fig-metal']} label="Equipamento" value={e.equip} />
        </Card>
        <Section title={cardio ? 'Antes de começar' : 'Posição inicial'}><T>{e.start}</T></Section>
        {e.steps.length ? (
          <Section title={cardio ? 'Como fazer' : 'Execução'}>
            {e.steps.map((st, i) => (
              <Row key={i} style={{ alignItems: 'flex-start' }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><T v="semi" style={{ color: c.accent, fontSize: 13 }}>{i + 1}</T></View>
                <T style={{ flex: 1 }}>{st}</T>
              </Row>
            ))}
          </Section>
        ) : null}
        <Section title="Respiração"><T>{e.resp}</T></Section>
        {e.err.length ? <Section title="Erros comuns">{e.err.map((x, i) => <T key={i}>{`•  ${x}`}</T>)}</Section> : null}
        <Card flat><T v="semi">Segurança</T><T v="small">{e.seg}</T></Card>
        {e.nota ? <T v="smallMuted">{e.nota}</T> : null}
        <T v="smallMuted">{`Arquivo de capa: ${e.image}`}</T>
        {e.custom ? <Btn title="Excluir este exercício" kind="danger" icon="trash" onPress={remove} /> : null}
      </ScrollView>
      {cardio ? <CardioFooter ex={e} /> : <Footer><Btn title="Adicionar ao treino" icon="plus" kind="primary" style={{ flex: 1 }} onPress={() => setPick(true)} /></Footer>}
      <Sheet visible={pick} onClose={() => setPick(false)}>
        <T v="h2">{`Adicionar "${e.name}"`}</T>
        <T v="smallMuted">Escolha o treino:</T>
        {[...s.workouts.map((w) => ({ id: w.id, name: w.name, sub: count(w.items.length, 'exercício', 'exercícios') })), { id: 'new', name: 'Novo treino', sub: '' }].map((w) => (
          <Pressable key={w.id} onPress={() => addTo(w.id)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: c.line, borderRadius: 12, padding: 12 }}>
            <View style={{ flex: 1 }}><T v="semi">{w.name}</T>{w.sub ? <T v="smallMuted">{w.sub}</T> : null}</View>
            <Icon name="plus" size={20} color={c.ink} />
          </Pressable>
        ))}
      </Sheet>
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card><T v="semi">{title}</T>{children}</Card>;
}

function MRow({ color, label, value, bold }: { color: string; label: string; value: string; bold?: boolean }) {
  return (
    <Row style={{ alignItems: 'flex-start' }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color, marginTop: 5 }} />
      <T v="smallMuted" style={{ width: 92 }}>{label}</T>
      <T v={bold ? 'semi' : 'small'} style={{ flex: 1 }}>{value}</T>
    </Row>
  );
}
