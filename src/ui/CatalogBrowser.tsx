import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Exercise, GEAR, GROUPS } from '@/data/catalog';
import { FigureCover } from '@/figure/Figure';
import { allExercises, CatalogFilter, count, emptyFilter, filterExercises } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Chip, Field, Row, Seg, T, Tag } from './components';
import { Icon } from './icons';
import { fonts, useColors } from './theme';

/** Lista do catálogo com busca e filtros. Com `onPick`, cada cartão ganha um botão que liga/desliga o exercício
 * no treino: "+" quando ainda não está, "✓" quando já está (`picked` = ids já no treino). */
export function CatalogBrowser({ onPick, picked, pickFor, header, topInset = true }: { onPick?: (ex: Exercise) => void; picked?: Set<string>; pickFor?: string; header?: React.ReactNode; topInset?: boolean }) {
  const { s } = useStore();
  const c = useColors();
  const ins = useSafeAreaInsets();
  const [f, setF] = useState<CatalogFilter>(emptyFilter);
  const [gearOpen, setGearOpen] = useState(false);
  const all = useMemo(() => allExercises(s), [s.custom]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => filterExercises(all, f), [all, f]);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    all.forEach((e) => e.groups.forEach((g) => (m[g] = (m[g] || 0) + 1)));
    return m;
  }, [all]);
  const set = (p: Partial<CatalogFilter>) => setF((x) => ({ ...x, ...p }));
  const openAdd = () => router.push({ pathname: '/novo-exercicio', params: { nome: f.q.trim(), grupo: f.group !== 'todos' && f.group !== 'calistenia' ? f.group : '', calistenia: f.group === 'calistenia' ? '1' : '', treino: pickFor ?? '' } });

  const top = (
    <View style={{ gap: 14, paddingBottom: 6 }}>
      {header}
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <T v="eyebrow">{count(all.length, 'exercício', 'exercícios')}</T>
          <T v="h1">Catálogo</T>
        </View>
        <Btn title="Adicionar exercício" icon="plus" kind="primary" small onPress={openAdd} />
      </Row>
      <View>
        <View style={{ position: 'absolute', left: 12, top: 13, zIndex: 1 }}><Icon name="search" size={20} color={c.muted} /></View>
        <Field value={f.q} onChangeText={(q) => set({ q })} placeholder="Pesquisar pelo nome" style={{ paddingLeft: 40 }} accessibilityLabel="Pesquisar exercício" autoCorrect={false} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip label="Todos" on={f.group === 'todos'} onPress={() => set({ group: 'todos' })} />
        <Chip label="Calistenia" on={f.group === 'calistenia'} onPress={() => set({ group: 'calistenia' })} />
        {GROUPS.map((g) => {
          const n = counts[g.id] || 0;
          const off = !!g.future && !n;
          return <Chip key={g.id} label={off ? `${g.name} · em breve` : `${g.name} ${n}`} disabled={off} on={f.group === g.id} onPress={() => set({ group: g.id })} />;
        })}
      </ScrollView>
      <Row>
        <View style={{ flex: 1 }}>
          <Seg options={[['todos', 'Todos'], ['academia', 'Academia'], ['casa', 'Casa']]} value={f.loc} onChange={(loc) => set({ loc })} />
        </View>
        <Pressable onPress={() => setGearOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Filtrar por equipamento"
          style={{ borderWidth: 1, borderColor: f.gear !== 'todos' ? c.ink : c.line, borderRadius: 12, paddingHorizontal: 12, height: 42, justifyContent: 'center', backgroundColor: c.surface, maxWidth: 150 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 13, color: c.ink }}>{f.gear === 'todos' ? 'Equipamento ▾' : GEAR[f.gear as keyof typeof GEAR]}</Text>
        </Pressable>
      </Row>
      {gearOpen ? (
        <Row wrap gap={8}>
          <Chip label="Todos" on={f.gear === 'todos'} onPress={() => { set({ gear: 'todos' }); setGearOpen(false); }} />
          {Object.entries(GEAR).map(([k, v]) => <Chip key={k} label={v} on={f.gear === k} onPress={() => { set({ gear: k }); setGearOpen(false); }} />)}
        </Row>
      ) : null}
      <T v="smallMuted">{`${list.length} resultado${list.length === 1 ? '' : 's'}`}</T>
    </View>
  );

  const addCard = (
    <Card flat style={{ alignItems: 'center', marginTop: 10 }}>
      <T v="smallMuted">{list.length ? 'Não encontrou o exercício que você faz?' : 'Nenhum exercício com esses filtros.'}</T>
      <Btn kind="primary" icon="plus" title={f.q.trim() ? `Adicionar "${f.q.trim()}"` : 'Adicionar exercício'} onPress={openAdd} />
      {!list.length ? <Btn kind="ghost" small title="Limpar filtros" onPress={() => setF(emptyFilter)} /> : null}
    </Card>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, paddingTop: topInset ? ins.top + 14 : 16, paddingBottom: 30 }}
      data={list}
      keyExtractor={(e) => e.id}
      numColumns={2}
      columnWrapperStyle={{ gap: 10 }}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={top}
      ListFooterComponent={addCard}
      initialNumToRender={8}
      windowSize={7}
      extraData={picked}
      renderItem={({ item: e }) => <ExerciseCard ex={e} onPick={onPick} picked={!!picked?.has(e.id)} />}
    />
  );
}

function ExerciseCard({ ex, onPick, picked }: { ex: Exercise; onPick?: (ex: Exercise) => void; picked?: boolean }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, maxWidth: '50%' }}>
      <Pressable onPress={() => router.push(`/exercicio/${ex.id}`)} accessibilityRole="button" accessibilityLabel={ex.name}
        style={({ pressed }) => ({ borderWidth: 1, borderColor: c.line, borderRadius: 14, overflow: 'hidden', backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 })}>
        <FigureCover ex={ex} />
        <View style={{ padding: 10, paddingTop: 8, gap: 3 }}>
          <Text style={{ fontFamily: fonts.semi, fontSize: 13.5, lineHeight: 17, color: c.ink }} numberOfLines={2}>{ex.name}</Text>
          <Text style={{ fontFamily: fonts.body, fontSize: 11.5, color: c.muted }} numberOfLines={2}>
            {ex.loc.map((l) => (l === 'academia' ? 'Academia' : 'Casa')).join(' · ')} · {GEAR[ex.gear]}
          </Text>
        </View>
      </Pressable>
      {ex.custom ? <View style={{ position: 'absolute', top: 8, left: 8 }}><Tag label="Seu" tone="accent" /></View> : null}
      {onPick ? (
        <Pressable onPress={() => onPick(ex)} accessibilityRole="button" accessibilityState={{ selected: !!picked }}
          accessibilityLabel={picked ? `Remover ${ex.name} do treino` : `Adicionar ${ex.name}`}
          accessibilityHint={picked ? 'Já está no treino. Toque para remover.' : 'Adiciona ao treino.'} hitSlop={6}
          style={{ position: 'absolute', top: 8, right: 8, width: 38, height: 38, borderRadius: 12, backgroundColor: picked ? c.good : c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={picked ? 'check' : 'plus'} size={20} color={picked ? '#FFFFFF' : c.accentInk} />
        </Pressable>
      ) : null}
    </View>
  );
}
