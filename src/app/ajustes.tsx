import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { askPermission, hasPermission, testReminder } from '@/notifications';
import { blankState, count, seedDemo, uid, WEEKDAYS } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Chip, Confirm, ConfirmState, Field, IconBtn, Row, T, TopBar } from '@/ui/components';
import { useColors } from '@/ui/theme';

export default function Settings() {
  const { s, update, toast, showBanner } = useStore();
  const c = useColors();
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [perm, setPerm] = useState<boolean | null>(null);
  useEffect(() => { hasPermission().then(setPerm).catch(() => setPerm(false)); }, []);
  const toggleDay = (d: number) => update((p) => ({ ...p, restWeekdays: p.restWeekdays.includes(d) ? p.restWeekdays.filter((x) => x !== d) : [...p.restWeekdays, d] }));
  const test = async () => {
    const ok = await testReminder(s.name);
    showBanner({ title: 'Cadê você?', body: `${s.name}, ontem era dia de treino e você não apareceu. Bora hoje? 💪` });
    if (ok) toast('Notificação do sistema chega em 3 segundos');
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Ajustes" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Field label="Seu nome (aparece nos relatórios)" defaultValue={s.name} maxLength={30} onChangeText={(t) => { const n = t.trim(); if (n) update((p) => ({ ...p, name: n })); }} />
        <Card>
          <T v="semi">Dias de descanso fixos</T>
          <T v="smallMuted">Nesses dias a notificação “Cadê você?” não dispara. Para um descanso avulso, use o botão “Descanso” na tela inicial.</T>
          <Row wrap gap={8}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} label={WEEKDAYS[d].slice(0, 3)} on={s.restWeekdays.includes(d)} onPress={() => toggleDay(d)} />)}
          </Row>
        </Card>
        <Card>
          <T v="semi">Meta semanal</T>
          <Row>
            <IconBtn name="back" label="Diminuir meta" onPress={() => update((p) => ({ ...p, weeklyGoal: Math.max(1, p.weeklyGoal - 1) }))} />
            <T v="big" style={{ flex: 1, textAlign: 'center' }}>{count(s.weeklyGoal, 'treino', 'treinos')}</T>
            <View style={{ transform: [{ rotate: '180deg' }] }}><IconBtn name="back" label="Aumentar meta" onPress={() => update((p) => ({ ...p, weeklyGoal: Math.min(7, p.weeklyGoal + 1) }))} /></View>
          </Row>
        </Card>
        <Card>
          <T v="semi">Notificação “Cadê você?”</T>
          <T v="smallMuted">{`Em dia de treino sem treino registrado, o celular avisa às ${s.notifyHour}h. Funciona sem internet e com o app fechado.`}</T>
          <Row>
            <IconBtn name="back" label="Mais cedo" onPress={() => update((p) => ({ ...p, notifyHour: (p.notifyHour + 23) % 24 }))} />
            <T v="big" style={{ flex: 1, textAlign: 'center' }}>{`${s.notifyHour}:00`}</T>
            <View style={{ transform: [{ rotate: '180deg' }] }}><IconBtn name="back" label="Mais tarde" onPress={() => update((p) => ({ ...p, notifyHour: (p.notifyHour + 1) % 24 }))} /></View>
          </Row>
          {perm === false ? <Btn title="Permitir notificações" kind="primary" onPress={async () => setPerm(await askPermission())} /> : null}
          <Btn title="Testar agora" kind="ghost" onPress={test} />
        </Card>
        <Card>
          <T v="semi">Dados</T>
          <T v="smallMuted">Tudo fica salvo apenas neste aparelho. Se você desinstalar o app, os dados são apagados.</T>
          {s.demo ? (
            <Btn title="Apagar dados de exemplo" kind="ghost" onPress={() => setConfirm({
              title: 'Apagar dados de exemplo?', text: 'Treinos, sessões e cardio de demonstração serão removidos. Seu nome e ajustes continuam.', yes: 'Apagar',
              run: () => update((p) => ({ ...p, workouts: [{ id: uid(), name: 'Meu primeiro treino', items: [] }], sessions: [], cardio: [], demo: false, created: Date.now(), restWeekdays: [0], active: null })),
            })} />
          ) : (
            <Btn title="Carregar dados de exemplo" kind="ghost" onPress={() => setConfirm({
              title: 'Carregar dados de exemplo?', text: 'Seus treinos e histórico atuais serão substituídos por 8 semanas de demonstração.', yes: 'Carregar',
              run: () => update((p) => seedDemo(p, Date.now())),
            })} />
          )}
          <Btn title="Apagar tudo e recomeçar" kind="danger" onPress={() => setConfirm({
            title: 'Apagar tudo?', text: 'Todos os seus dados deste aparelho serão apagados.', yes: 'Apagar tudo',
            run: () => { update(() => blankState()); router.replace('/boas-vindas'); },
          })} />
        </Card>
      </ScrollView>
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </View>
  );
}
