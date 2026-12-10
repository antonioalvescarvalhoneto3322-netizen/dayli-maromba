import { View } from 'react-native';
import { router } from 'expo-router';
import { FigureCover } from '@/figure/Figure';
import { count, findExercise, GROUP_NAME, uid } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Row, Screen, T, Tag } from '@/ui/components';

export default function Workouts() {
  const { s, update } = useStore();
  const create = () => {
    const id = uid();
    update((p) => ({ ...p, workouts: [...p.workouts, { id, name: 'Treino ' + String.fromCharCode(65 + (p.workouts.length % 26)), items: [] }] }));
    router.push(`/treino/${id}`);
  };
  const start = (id: string) => router.push(s.active ? '/sessao' : { pathname: '/sessao', params: { treino: id } });
  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View><T v="eyebrow">Seus treinos</T><T v="h1">Treinos</T></View>
        <Btn title="Novo" icon="plus" kind="primary" small onPress={create} />
      </Row>
      {s.workouts.length === 0 ? (
        <Card flat style={{ alignItems: 'center' }}>
          <T v="muted">Você ainda não tem treinos.</T>
          <Btn title="Criar treino" kind="primary" onPress={create} />
        </Card>
      ) : null}
      {s.workouts.map((w) => {
        const exs = w.items.map((i) => findExercise(s, i.exId)).filter((e) => !!e);
        const sets = w.items.reduce((a, i) => a + i.sets, 0);
        const groups = [...new Set(exs.map((e) => GROUP_NAME[e.group]))].join(', ');
        return (
          <Card key={w.id}>
            <T v="h2">{w.name}</T>
            {exs.length ? (
              <Row gap={6}>
                {exs.slice(0, 5).map((e) => <View key={e.id} style={{ width: 46, borderRadius: 10, overflow: 'hidden' }}><FigureCover ex={e} /></View>)}
                {exs.length > 5 ? <Tag label={`+${exs.length - 5}`} /> : null}
              </Row>
            ) : null}
            {/* treino só de cardio não tem séries: não mostra "0 séries" */}
            <T v="smallMuted">{`${count(exs.length, 'exercício', 'exercícios')}${sets ? ' · ' + count(sets, 'série', 'séries') : ''}${groups ? ' · ' + groups : ''}`}</T>
            <Row>
              <Btn title={s.active?.workoutId === w.id ? 'Continuar' : 'Iniciar'} icon="play" kind="primary" style={{ flex: 1 }} disabled={!exs.length} onPress={() => start(w.id)} />
              <Btn title="Editar" kind="ghost" onPress={() => router.push(`/treino/${w.id}`)} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
