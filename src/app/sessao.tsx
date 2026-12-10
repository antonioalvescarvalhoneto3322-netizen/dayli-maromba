import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { FigureCover } from '@/figure/Figure';
import {
  ActiveSession, activeOrder, addSet, cardioElapsed, findExercise, finishActive, fmtKg, fmtLoad, fmtTime, loadParts, parseNum, patchSet, plural,
  removeSet, resetSessionCardio, RestCommand, RestTimer, startActive, toggleSessionCardio, toggleSetDone, volumeOf,
} from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Btn, Card, Confirm, ConfirmState, Row, Sheet, Stat, T } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { fonts, useColors } from '@/ui/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Summary = { sec: number; sets: number; volume: number; prs: { exId: string; kg: number }[]; cardio: { name: string; sec: number }[] } | null;

export default function SessionScreen() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const { treino } = useLocalSearchParams<{ treino?: string }>();
  const { s, update, startRest, stopRest, addRest, toast } = useStore();
  const c = useColors();
  const ins = useSafeAreaInsets();
  const now = useNow(500);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [summary, setSummary] = useState<Summary>(null);

  // inicia o treino pedido (se ainda não houver um em andamento)
  useEffect(() => {
    if (s.active || !treino) return;
    const w = s.workouts.find((x) => x.id === treino);
    if (w) update((p) => (p.active ? p : { ...p, active: startActive(w, Date.now()) }));
  }, [treino]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = s.active;
  // exercícios na ordem do treino; as séries de cada um identificadas pelo id (nunca pela posição na lista).
  // Cardio não tem séries: tem um cronômetro.
  const groups = useMemo(() => {
    if (!a) return [];
    const ids: Record<string, string[]> = {};
    a.sets.forEach((x) => { (ids[x.exId] = ids[x.exId] || []).push(x.id); });
    return activeOrder(a)
      .map((exId) => ({ exId, ids: ids[exId] ?? [], cardio: (a.cardio ?? []).find((cd) => cd.exId === exId) ?? null }))
      .filter((g) => g.cardio || g.ids.length);
  }, [a]);

  // estado mais recente para toques rápidos seguidos (antes de a tela redesenhar)
  const cur = useRef<{ a: ActiveSession | null; rest: RestTimer | null }>({ a: s.active, rest: s.rest });
  useEffect(() => { cur.current = { a: s.active, rest: s.rest }; });
  /** Aplica uma operação nas séries e executa o comando de descanso que ela devolver. */
  const run = (op: (a: ActiveSession, rest: RestTimer | null) => { active: ActiveSession; rest: RestCommand }) => {
    const base = cur.current.a;
    if (!base) return;
    const res = op(base, cur.current.rest);
    cur.current = { ...cur.current, a: res.active };
    update((p) => (p.active ? { ...p, active: res.active } : p));
    if (res.rest?.kind === 'start') {
      Vibration.vibrate(40);
      startRest(res.rest.seconds, res.rest.source);
      // cópia local só usada para saber qual série iniciou o descanso; o fim real fica no store
      cur.current.rest = { total: res.rest.seconds, end: 0, source: res.rest.source };
    } else if (res.rest?.kind === 'stop') {
      stopRest();
      cur.current.rest = null;
    }
  };

  if (summary) return <SummaryView summary={summary} onClose={() => { setSummary(null); router.back(); }} />;
  if (!a) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 16, paddingTop: ins.top + 16, gap: 12 }}>
        <T v="muted">Nenhum treino em andamento.</T>
        <Btn title="Voltar" onPress={() => router.back()} />
      </View>
    );
  }
  const patch = (id: string, v: { kg?: number; reps?: number }) => run((x) => ({ active: patchSet(x, id, v), rest: null }));
  const toggle = (id: string) => run((x, rest) => toggleSetDone(x, id, rest));
  const remove = (id: string) => run((x, rest) => removeSet(x, id, rest));
  const add = (exId: string) => run((x) => ({ active: addSet(x, exId), rest: null }));
  const cardioToggle = (exId: string) => run((x) => ({ active: toggleSessionCardio(x, exId, Date.now()), rest: null }));
  const cardioReset = (exId: string) => run((x) => ({ active: resetSessionCardio(x, exId), rest: null }));
  const finish = () => {
    const res = finishActive(s, Date.now());
    if (!res) { toast('Marque uma série como feita ou o tempo de um cardio'); return; }
    stopRest();
    update(() => res.state);
    setSummary({
      sec: res.session.sec, sets: res.session.sets.filter((x) => x.done).length, volume: res.session.volume, prs: res.prs,
      cardio: res.cardio.map((x) => ({ name: x.type, sec: x.sec })),
    });
  };
  const quit = () => setConfirm({
    title: 'Sair sem salvar?', text: 'As séries marcadas neste treino serão descartadas.', yes: 'Sair',
    run: () => { stopRest(); update((p) => ({ ...p, active: null })); router.back(); },
  });
  const doneN = a.sets.filter((x) => x.done).length;
  const r = s.rest;
  const left = r ? Math.max(0, (r.end - now) / 1000) : 0;
  const cardioSec = (a.cardio ?? []).reduce((t, cd) => t + cardioElapsed(cd, now), 0);
  const progress = [
    a.sets.length ? `${doneN}/${a.sets.length} ${plural(a.sets.length, 'série', 'séries')} · ${fmtLoad(volumeOf(a.sets))}` : '',
    (a.cardio ?? []).length ? `cardio ${fmtTime(cardioSec)}` : '',
  ].filter(Boolean).join(' · ');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingTop: ins.top + 8, paddingBottom: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderColor: c.line }}>
        <Btn title="Minimizar" kind="ghost" small onPress={() => router.back()} />
        <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.semi, fontSize: 15, color: c.ink }} numberOfLines={1}>{a.name}</Text>
        <Btn title="Concluir" kind="primary" small onPress={finish} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Card style={{ alignItems: 'center', gap: 4 }}>
          <T v="eyebrow">Tempo de treino</T>
          <T v="h1" style={{ fontSize: 62, lineHeight: 66, fontVariant: ['tabular-nums'] }}>{fmtTime((now - a.start) / 1000)}</T>
          <T v="smallMuted">{progress}</T>
        </Card>
        {groups.map((g) => {
          const e = findExercise(s, g.exId);
          if (!e) return null;
          if (g.cardio) {
            const cd = g.cardio;
            const el = cardioElapsed(cd, now);
            return (
              <Card key={g.exId} style={{ gap: 10 }}>
                <Row>
                  <Pressable onPress={() => router.push(`/exercicio/${e.id}`)} style={{ width: 48, borderRadius: 10, overflow: 'hidden' }} accessibilityLabel={`Ver ${e.name}`}><FigureCover ex={e} /></Pressable>
                  <View style={{ flex: 1 }}><T v="semi" numberOfLines={2}>{e.name}</T><T v="smallMuted">Cardio · só cronômetro</T></View>
                </Row>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 48, color: cd.run ? c.accent : c.ink, fontVariant: ['tabular-nums'] }} accessibilityLabel={`Tempo de ${e.name}: ${fmtTime(el)}`}>{fmtTime(el)}</Text>
                  <Row gap={8}>
                    {!cd.run && el >= 1 ? <Btn title="Zerar" kind="ghost" small onPress={() => cardioReset(g.exId)} /> : null}
                    <Btn title={cd.run ? 'Pausar' : el >= 1 ? 'Continuar' : 'Iniciar'} icon={cd.run ? 'pause' : 'play'} kind="primary" onPress={() => cardioToggle(g.exId)} />
                  </Row>
                </Row>
              </Card>
            );
          }
          return (
            <Card key={g.exId} style={{ gap: 8 }}>
              <Row>
                <Pressable onPress={() => router.push(`/exercicio/${e.id}`)} style={{ width: 48, borderRadius: 10, overflow: 'hidden' }} accessibilityLabel={`Ver execução de ${e.name}`}><FigureCover ex={e} /></Pressable>
                <View style={{ flex: 1 }}><T v="semi" numberOfLines={2}>{e.name}</T><T v="smallMuted">{`Descanso ${a.rest[g.exId] || 90} s`}</T></View>
              </Row>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {['Série', 'kg', 'Reps', '', ''].map((h, i) => <Text key={i} style={{ flex: [0.6, 1, 1, 0.8, 0.4][i], textAlign: 'center', fontFamily: fonts.semi, fontSize: 11, color: c.muted }}>{h.toUpperCase()}</Text>)}
              </View>
              {g.ids.map((sid, n) => {
                const x = a.sets.find((y) => y.id === sid);
                if (!x) return null;
                const inp = { borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, borderRadius: 10, height: 42, textAlign: 'center' as const, color: c.ink, fontFamily: fonts.semi, fontSize: 16 };
                return (
                  <View key={sid} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <Text style={{ flex: 0.6, textAlign: 'center', fontFamily: fonts.bold, color: c.muted }}>{n + 1}</Text>
                    <TextInput style={[inp, { flex: 1, minWidth: 0, width: 0 }]} keyboardType="decimal-pad" defaultValue={x.kg ? fmtKg(x.kg) : ''} placeholder={e.cal ? 'corpo' : '0'} placeholderTextColor={c.muted} onChangeText={(t) => patch(sid, { kg: parseNum(t) })} accessibilityLabel={`Carga da série ${n + 1}`} />
                    <TextInput style={[inp, { flex: 1, minWidth: 0, width: 0 }]} keyboardType="number-pad" defaultValue={x.reps ? String(x.reps) : ''} placeholder="0" placeholderTextColor={c.muted} onChangeText={(t) => patch(sid, { reps: Math.round(parseNum(t)) })} accessibilityLabel={`Repetições da série ${n + 1}`} />
                    <Pressable onPress={() => toggle(sid)} accessibilityRole="checkbox" accessibilityState={{ checked: x.done }} accessibilityLabel={`Série ${n + 1} feita`}
                      style={{ flex: 0.8, minWidth: 0, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? c.good : c.surface2, borderWidth: 1, borderColor: x.done ? c.good : c.line }}>
                      <Icon name="check" size={20} color={x.done ? '#fff' : c.muted} />
                    </Pressable>
                    <Pressable onPress={() => remove(sid)} hitSlop={6} accessibilityLabel={`Remover série ${n + 1}`} style={{ flex: 0.4, alignItems: 'center' }}>
                      <Icon name="close" size={16} color={c.muted} />
                    </Pressable>
                  </View>
                );
              })}
              <Btn title="Adicionar série" icon="plus" kind="ghost" small onPress={() => add(g.exId)} />
            </Card>
          );
        })}
        <Btn title="Sair sem salvar" kind="danger" onPress={quit} />
      </ScrollView>
      {r ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: ins.bottom + 12, backgroundColor: c.ink, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: c.bg, opacity: 0.75, fontFamily: fonts.body, fontSize: 12 }}>Descanso</Text>
            <Text style={{ color: c.bg, fontFamily: fonts.display, fontSize: 30, fontVariant: ['tabular-nums'] }}>{fmtTime(left)}</Text>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(127,127,127,0.35)', overflow: 'hidden' }}>
              <View style={{ height: 4, width: `${(100 * left) / r.total}%`, backgroundColor: c.good }} />
            </View>
          </View>
          <Pressable onPress={() => addRest(15)} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: 'rgba(127,127,127,0.3)' }}><Text style={{ color: c.bg, fontFamily: fonts.semi }}>+15 s</Text></Pressable>
          <Pressable onPress={stopRest} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: 'rgba(127,127,127,0.3)' }}><Text style={{ color: c.bg, fontFamily: fonts.semi }}>Pular</Text></Pressable>
        </View>
      ) : null}
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </View>
  );
}

function SummaryView({ summary, onClose }: { summary: NonNullable<Summary>; onClose: () => void }) {
  const { s } = useStore();
  const c = useColors();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Sheet visible onClose={onClose}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <T v="eyebrow">Treino concluído</T>
          <T v="h1" style={{ textAlign: 'center' }}>{`Parabéns, ${s.name}!`}</T>
        </View>
        <Row style={{ alignItems: 'stretch' }}>
          <Stat value={fmtTime(summary.sec)} label="duração" />
          {summary.sets || !summary.cardio.length ? (<>
            <Stat value={summary.sets} label={plural(summary.sets, 'série', 'séries')} />
            <Stat value={loadParts(summary.volume).v} label={`${loadParts(summary.volume).u} levantados`} />
          </>) : (
            // treino só de cardio: no lugar de "0 séries" e "0 kg", o tempo de cardio
            <Stat value={fmtTime(summary.cardio.reduce((t, x) => t + x.sec, 0))} label="de cardio" />
          )}
        </Row>
        {summary.cardio.length ? (
          <Card>
            <T v="semi">Cardio</T>
            {summary.cardio.map((x, i) => (
              <Row key={i} style={{ justifyContent: 'space-between' }}>
                <T v="small" style={{ flex: 1 }}>{x.name}</T>
                <T v="semi">{fmtTime(x.sec)}</T>
              </Row>
            ))}
          </Card>
        ) : null}
        {summary.prs.length ? (
          <Card>
            <T v="semi">Novas marcas pessoais</T>
            {summary.prs.map((p) => (
              <Row key={p.exId} style={{ justifyContent: 'space-between' }}>
                <T v="small" style={{ flex: 1 }}>{findExercise(s, p.exId)?.name ?? ''}</T>
                <T v="semi" style={{ color: c.good }}>{`${fmtKg(p.kg)} kg`}</T>
              </Row>
            ))}
          </Card>
        ) : null}
        <Btn title="Fechar" kind="primary" onPress={onClose} />
        <View style={{ height: ins.bottom }} />
      </Sheet>
    </View>
  );
}
