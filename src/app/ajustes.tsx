import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { askPermission, hasPermission, testReminder } from '@/notifications';
import { exportBackup, pickBackupText } from '@/backup';
import { backupFileName, blankState, count, dshort, makeBackup, parseBackup, seedDemo, uid, WEEKDAYS } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Card, Chip, Confirm, ConfirmState, Field, IconBtn, Row, T, TopBar } from '@/ui/components';
import { useColors } from '@/ui/theme';

export default function Settings() {
  const { s, update, toast, showBanner } = useStore();
  const c = useColors();
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [perm, setPerm] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const doExport = async () => {
    if (s.active) { toast('Conclua ou saia do treino em andamento antes de fazer o backup'); return; }
    setBusy(true);
    try {
      const r = await exportBackup(backupFileName(Date.now()), makeBackup(s, Date.now()));
      if (r === 'unavailable') toast('Não foi possível abrir o compartilhamento neste aparelho');
    } catch {
      toast('Não foi possível gerar o backup. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };
  const doImport = async () => {
    let text: string | null = null;
    try {
      text = await pickBackupText();
    } catch {
      toast('Não foi possível ler o arquivo escolhido.');
      return;
    }
    if (text === null) return;
    const r = parseBackup(text);
    if (!r.ok) { toast(r.error); return; }
    const b = r.summary;
    setConfirm({
      title: 'Restaurar backup?',
      text: `Backup de ${b.name}${b.exportedAt ? ` (${dshort(b.exportedAt)})` : ''}: ${count(b.sessions, 'treino feito', 'treinos feitos')}, ${count(b.workouts, 'treino montado', 'treinos montados')} e ${count(b.cardio, 'cardio', 'cardios')}. Os dados atuais deste aparelho serão substituídos.`,
      yes: 'Restaurar',
      run: () => { update(() => r.state); toast('Backup restaurado'); },
    });
  };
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
          <T v="semi">Backup</T>
          <T v="smallMuted">Salve uma cópia dos seus treinos em arquivo (Google Drive, WhatsApp, e-mail…) para não perder nada ao trocar de celular ou reinstalar o app.</T>
          <Btn title={busy ? 'Gerando backup…' : 'Fazer backup agora'} kind="primary" disabled={busy} onPress={doExport} />
          <Btn title="Restaurar de um arquivo" kind="ghost" onPress={doImport} />
        </Card>
        <Card>
          <T v="semi">Dados</T>
          <T v="smallMuted">Tudo fica salvo apenas neste aparelho. Se você desinstalar o app sem um backup, os dados são apagados.</T>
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
        <Card flat>
          <T v="semi">Sobre</T>
          <T v="smallMuted">{`Daily Maromba ${Constants.expoConfig?.version ?? ''} · seus dados ficam só neste aparelho.`}</T>
          <Btn title="Política de privacidade" kind="ghost" onPress={() => router.push('/privacidade')} />
          <Btn title="Termos de uso" kind="ghost" onPress={() => router.push('/termos')} />
        </Card>
      </ScrollView>
      <Confirm state={confirm} onClose={() => setConfirm(null)} />
    </View>
  );
}
