import { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { count, setInWorkout } from '@/store/model';
import { useStore } from '@/store/store';
import { CatalogBrowser } from '@/ui/CatalogBrowser';
import { Btn, Card, Row, T, TopBar } from '@/ui/components';
import { useColors } from '@/ui/theme';

/** Catálogo em modo "escolher": "+" adiciona o exercício ao treino; tocar de novo ("✓") remove. */
export default function PickExercises() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s, update, toast } = useStore();
  const c = useColors();
  const w = s.workouts.find((x) => x.id === id);
  const picked = useMemo(() => new Set(w?.items.map((i) => i.exId) ?? []), [w]);
  // estado mais recente mesmo entre toques rápidos (antes de a tela redesenhar)
  const latest = useRef(picked);
  useEffect(() => { latest.current = picked; }, [picked]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Adicionar exercícios" onBack={() => router.back()} right={<Btn title="Concluir" kind="primary" small onPress={() => router.back()} />} />
      <CatalogBrowser
        topInset={false}
        pickFor={w?.id}
        picked={picked}
        header={w ? (
          <Card flat><Row><T v="small" style={{ flex: 1 }}>{`Adicionando em "${w.name}" (${count(w.items.length, 'exercício', 'exercícios')}). Toque no + para adicionar e no ✓ para remover.`}</T></Row></Card>
        ) : null}
        onPick={(ex) => {
          if (!w) return;
          const add = !latest.current.has(ex.id);
          const next = new Set(latest.current);
          if (add) next.add(ex.id); else next.delete(ex.id);
          latest.current = next;
          update((p) => ({ ...p, workouts: p.workouts.map((x) => (x.id === w.id ? setInWorkout(x, ex, add) : x)) }));
          toast(add ? `${ex.name} adicionado ao treino` : `${ex.name} removido do treino`);
        }}
      />
    </View>
  );
}
