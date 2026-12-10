import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { GroupId, GROUPS } from '@/data/catalog';
import { addToWorkout, EXERCISE_NAME_MAX, makeCustomExercise } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Chip, Field, Footer, Row, Seg, T, TopBar } from '@/ui/components';
import { useColors } from '@/ui/theme';

/** "Adicionar exercício": nome + categoria; o resto é opcional. */
export default function NewExercise() {
  const p = useLocalSearchParams<{ nome?: string; grupo?: string; calistenia?: string; treino?: string }>();
  const { s, update, toast } = useStore();
  const c = useColors();
  const [name, setName] = useState(p.nome ?? '');
  const [group, setGroup] = useState<GroupId | ''>((p.grupo as GroupId) || '');
  const [type, setType] = useState<'load' | 'bw'>(p.calistenia ? 'bw' : 'load');
  const [loc, setLoc] = useState<'ac' | 'a' | 'c'>('ac');
  const [desc, setDesc] = useState('');
  const [more, setMore] = useState(false);
  const [err, setErr] = useState('');
  const save = () => {
    if (!group) { setErr('Escolha a categoria do exercício.'); return; }
    const res = makeCustomExercise(s, { name, group, bodyweight: type === 'bw', loc, desc });
    if ('error' in res) { setErr(res.error); return; }
    const ex = res.exercise;
    const wid = p.treino;
    update((st) => ({ ...st, custom: [...st.custom, ex], workouts: wid ? st.workouts.map((w) => (w.id === wid ? addToWorkout(w, ex) : w)) : st.workouts }));
    toast(wid ? 'Adicionado ao catálogo e ao treino' : 'Exercício adicionado ao catálogo');
    if (wid) router.back();
    else router.replace(`/exercicio/${ex.id}`);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Adicionar exercício" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <T v="muted">Faz um exercício que não está no catálogo? Coloque o nome e a categoria. Ele passa a aparecer no catálogo e pode entrar nos seus treinos e relatórios.</T>
        <View style={{ gap: 6 }}>
          <Field label="Nome do exercício" value={name} onChangeText={(t) => { setName(t); setErr(''); }} placeholder="Ex.: Muscle-up" accessibilityHint={`Até ${EXERCISE_NAME_MAX} caracteres`}
            style={name.trim().length > EXERCISE_NAME_MAX ? { borderColor: c.bad } : undefined} />
          <T v="smallMuted" style={{ alignSelf: 'flex-end', color: name.trim().length > EXERCISE_NAME_MAX ? c.bad : c.muted }}>{`${name.trim().length}/${EXERCISE_NAME_MAX}`}</T>
        </View>
        <View style={{ gap: 8 }}>
          <T v="smallMuted" style={{ fontWeight: '600' }}>Categoria</T>
          <Row wrap gap={8}>
            {GROUPS.map((g) => <Chip key={g.id} label={g.name} on={group === g.id} onPress={() => { setGroup(g.id); setErr(''); }} />)}
          </Row>
        </View>
        <Card flat>
          <Btn title={more ? 'Menos detalhes' : 'Mais detalhes (opcional)'} kind="ghost" small onPress={() => setMore((m) => !m)} />
          {more ? (<>
            {group === 'cardio' ? <T v="smallMuted">Cardio é só cronômetro: sem séries, repetições nem carga.</T> : (<>
              <T v="smallMuted">Tipo</T>
              <Seg options={[['load', 'Com carga (kg)'], ['bw', 'Calistenia']]} value={type} onChange={setType} />
            </>)}
            <T v="smallMuted">Local</T>
            <Seg options={[['ac', 'Academia e casa'], ['a', 'Academia'], ['c', 'Casa']]} value={loc} onChange={setLoc} />
            <Field label="Como fazer" value={desc} onChangeText={setDesc} placeholder="Descrição curta da execução" maxLength={200} multiline style={{ minHeight: 70, paddingTop: 10 }} />
          </>) : null}
        </Card>
        {err ? <T v="small" style={{ color: c.bad }}>{err}</T> : null}
      </ScrollView>
      <Footer><Btn title="Adicionar ao catálogo" kind="primary" style={{ flex: 1 }} onPress={save} /></Footer>
    </View>
  );
}
