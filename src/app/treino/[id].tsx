import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FigureCover } from '@/figure/Figure';
import { findExercise, GROUP_NAME, parseNum, validateWorkoutName, WORKOUT_NAME_MAX, WorkoutItem } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Confirm, ConfirmState, Field, Footer, IconBtn, Row, T, TopBar } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { useColors } from '@/ui/theme';

export default function EditWorkout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s, update, toast } = useStore();
  const c = useColors();
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const stored = s.workouts.find((x) => x.id === id);
  // rascunho do nome: o texto digitado nunca é alterado nem cortado; só vai para o treino quando é válido
  const [name, setName] = useState(stored?.name ?? '');
  const [showErr, setShowErr] = useState(false);
  const check = validateWorkoutName(name);
  const nameLen = name.trim().length;
  // ao sair pelo botão "voltar" do Android com nome inválido, avisa qual nome ficou salvo
  const exitInfo = useRef({ invalid: false, kept: '', deleting: false });
  useEffect(() => { exitInfo.current = { ...exitInfo.current, invalid: !check.ok, kept: stored?.name ?? '' }; });
  useEffect(() => () => {
    const e = exitInfo.current;
    if (e.invalid && !e.deleting && e.kept) toast(`Nome não salvo: o treino continua como “${e.kept}”.`);
  }, [toast]);
  const w = s.workouts.find((x) => x.id === id);
  if (!w) return <View style={{ flex: 1, backgroundColor: c.bg }}><TopBar title="Treino" onBack={() => router.back()} /></View>;
  const setW = (fn: (items: WorkoutItem[]) => WorkoutItem[], name?: string) =>
    update((p) => ({ ...p, workouts: p.workouts.map((x) => (x.id === w.id ? { ...x, name: name ?? x.name, items: fn(x.items) } : x)) }));
  const setItem = (i: number, patch: Partial<WorkoutItem>) => setW((items) => items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: number) => setW((items) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return items;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  const del = () => setConfirm({
    title: 'Excluir treino?', text: 'O histórico das sessões já feitas continua nos relatórios.', yes: 'Excluir',
    run: () => { exitInfo.current.deleting = true; update((p) => ({ ...p, workouts: p.workouts.filter((x) => x.id !== w.id) })); router.back(); },
  });
  const onName = (t: string) => {
    setName(t);
    const v = validateWorkoutName(t);
    if (v.ok) setW((items) => items, v.name);
  };
  /** Salvar/voltar: com nome inválido, fica na tela e mostra o motivo. */
  const leave = () => {
    if (!check.ok) { setShowErr(true); return; }
    router.back();
  };
  const over = nameLen > WORKOUT_NAME_MAX;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Editar treino" onBack={leave} right={<Btn title="Excluir" kind="danger" small onPress={del} />} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Field label="Nome do treino" value={name} onChangeText={onName} accessibilityHint={`Até ${WORKOUT_NAME_MAX} caracteres`}
            style={!check.ok && (showErr || over) ? { borderColor: c.bad } : undefined} />
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <T v="small" style={{ flex: 1, color: c.bad }}>{!check.ok && (showErr || over) ? check.error : ''}</T>
            <T v="smallMuted" style={over ? { color: c.bad } : undefined}>{`${nameLen}/${WORKOUT_NAME_MAX}`}</T>
          </Row>
        </View>
        {w.items.length === 0 ? <Card flat style={{ alignItems: 'center' }}><T v="muted">Nenhum exercício ainda.</T></Card> : null}
        {w.items.map((it, i) => {
          const e = findExercise(s, it.exId);
          if (!e) return null;
          return (
            <Card key={it.exId} style={{ gap: 10 }}>
              <Row>
                <Pressable onPress={() => router.push(`/exercicio/${e.id}`)} style={{ width: 50, borderRadius: 10, overflow: 'hidden' }} accessibilityLabel={`Ver ${e.name}`}><FigureCover ex={e} /></Pressable>
                <View style={{ flex: 1 }}><T v="semi" numberOfLines={2}>{e.name}</T><T v="smallMuted">{GROUP_NAME[e.group]}</T></View>
                <Pressable onPress={() => move(i, -1)} hitSlop={6} accessibilityLabel="Subir" disabled={i === 0} style={{ opacity: i === 0 ? 0.3 : 1, padding: 4 }}><T v="semi">▲</T></Pressable>
                <Pressable onPress={() => move(i, 1)} hitSlop={6} accessibilityLabel="Descer" disabled={i === w.items.length - 1} style={{ opacity: i === w.items.length - 1 ? 0.3 : 1, padding: 4 }}><T v="semi">▼</T></Pressable>
                <Pressable onPress={() => setW((items) => items.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={`Remover ${e.name}`} style={{ padding: 4 }}><Icon name="close" size={18} color={c.muted} /></Pressable>
              </Row>
              {it.cardio ? (
                <Row gap={8}>
                  <Icon name="timer" size={18} color={c.muted} />
                  <T v="smallMuted" style={{ flex: 1 }}>Só cronômetro: você marca o tempo durante o treino.</T>
                </Row>
              ) : (<>
              <Row>
                <T v="smallMuted" style={{ width: 52 }}>Séries</T>
                <IconBtn name="back" label="Menos uma série" onPress={() => setItem(i, { sets: Math.max(1, it.sets - 1) })} />
                <T v="big" style={{ minWidth: 34, textAlign: 'center' }}>{it.sets}</T>
                <View style={{ transform: [{ rotate: '180deg' }] }}><IconBtn name="back" label="Mais uma série" onPress={() => setItem(i, { sets: Math.min(20, it.sets + 1) })} /></View>
              </Row>
              <Row style={{ alignItems: 'flex-end' }}>
                <View style={{ flex: 1 }}><Field label="Repetições" keyboardType="number-pad" defaultValue={String(it.reps)} onChangeText={(t) => setItem(i, { reps: Math.round(parseNum(t)) })} /></View>
                <View style={{ flex: 1 }}><Field label="Carga (kg)" keyboardType="decimal-pad" defaultValue={it.kg ? String(it.kg).replace('.', ',') : ''} placeholder={e.cal ? 'corpo' : '0'} onChangeText={(t) => setItem(i, { kg: parseNum(t) })} /></View>
                <View style={{ flex: 1 }}><Field label="Descanso (s)" keyboardType="number-pad" defaultValue={String(it.rest)} onChangeText={(t) => setItem(i, { rest: Math.round(parseNum(t)) })} /></View>
              </Row>
              </>)}
            </Card>
          );
        })}
        <Btn title="Adicionar exercícios do catálogo" icon="plus" kind="ghost" onPress={() => router.push(`/escolher/${w.id}`)} />
      </ScrollView>
      <Footer><Btn title="Salvar" kind="primary" style={{ flex: 1 }} onPress={leave} /></Footer>
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </View>
  );
}
