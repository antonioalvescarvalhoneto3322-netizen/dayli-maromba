import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { addDays, count, dayState, dkey, dshort, plural, fmtLoad, fmtTime, loadParts, isRestDay, streak, trainedOn, weekStart, WEEKDAYS } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Btn, Card, IconBtn, Row, Screen, Stat, T, Tag } from '@/ui/components';
import { Legend } from '@/ui/Legend';
import { fonts, useColors } from '@/ui/theme';

const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function Home() {
  const { s, update, toast } = useStore();
  const c = useColors();
  const now = useNow(60_000);
  const ws = weekStart(now);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const todayK = dkey(now);
  const doneWeek = days.filter((d) => dayState(s, d, now) === 'done').length;
  const restToday = isRestDay(s, now);
  const trainedToday = trainedOn(s, todayK);
  const lastS = [...s.sessions].sort((a, b) => b.date - a.date)[0];
  const vWeek = s.sessions.filter((x) => x.date >= ws).reduce((a, x) => a + x.volume, 0);
  const withItems = s.workouts.filter((w) => w.items.length);
  const st = streak(s, now);
  const next = withItems.length ? withItems[s.sessions.length % withItems.length] : null;

  const startWorkout = (id: string) => {
    if (s.active) { router.push('/sessao'); return; }
    router.push({ pathname: '/sessao', params: { treino: id } });
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T v="eyebrow">{`${WEEKDAYS[new Date(now).getDay()]}, ${dshort(now)}`}</T>
          <T v="h1" numberOfLines={1}>{`Olá, ${s.name}`}</T>
        </View>
        <IconBtn name="gear" label="Ajustes" onPress={() => router.push('/ajustes')} />
      </Row>
      {s.demo ? (
        <Row><Tag label="Exemplo" tone="accent" /><T v="smallMuted" style={{ flex: 1 }}>Os números abaixo vêm dos dados de demonstração.</T></Row>
      ) : null}

      <Card>
        {trainedToday ? (<>
          <Tag label="Treino de hoje concluído" tone="good" />
          <T>{`Mandou bem, ${s.name}. Descanse e hidrate-se.`}</T>
        </>) : restToday ? (<>
          <Tag label="Dia de descanso" />
          <T>Hoje é para recuperar. A notificação “Cadê você?” não dispara em dias de descanso.</T>
          {s.restDates.includes(todayK) ? (
            <Btn title="Desmarcar descanso de hoje" kind="ghost" small onPress={() => update((p) => ({ ...p, restDates: p.restDates.filter((k) => k !== todayK) }))} />
          ) : null}
        </>) : (<>
          <T v="smallMuted">Sugestão para hoje</T>
          <T v="h2">{next ? next.name : 'Monte seu primeiro treino'}</T>
          <Row>
            {next ? <Btn title={s.active ? 'Continuar treino' : 'Iniciar treino'} icon="play" kind="primary" style={{ flex: 1 }} onPress={() => startWorkout(next.id)} />
              : <Btn title="Montar treino" icon="plus" kind="primary" style={{ flex: 1 }} onPress={() => router.push('/treinos')} />}
            <Btn title="Descanso" icon="moon" kind="ghost" onPress={() => { update((p) => ({ ...p, restDates: [...p.restDates, todayK] })); toast('Hoje marcado como descanso'); }} />
          </Row>
        </>)}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T v="semi">Esta semana</T>
          <T v="smallMuted">{`${doneWeek} de ${count(s.weeklyGoal, 'treino', 'treinos')}`}</T>
        </Row>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {days.map((d) => {
            const st = dayState(s, d, now);
            const isT = dkey(d) === todayK;
            return (
              <View key={d} style={{ flex: 1, alignItems: 'center', gap: 5 }} accessible accessibilityLabel={`${WEEKDAYS[new Date(d).getDay()]} ${new Date(d).getDate()}: ${{ done: 'treinou', rest: 'descanso', miss: 'faltou', fut: '' }[st]}`}>
                <Text style={{ fontFamily: fonts.semi, fontSize: 11, color: c.muted }}>{WD[new Date(d).getDay()]}</Text>
                <View style={{
                  width: '100%', aspectRatio: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: st === 'done' ? c.accent : st === 'rest' ? c.line : c.surface2,
                  borderWidth: 1.5, borderColor: st === 'miss' ? c.bad : isT ? c.ink : 'transparent',
                }}>
                  <Text style={{ fontFamily: fonts.semi, fontSize: 13, color: st === 'done' ? c.accentInk : st === 'miss' ? c.bad : c.ink }}>{new Date(d).getDate()}</Text>
                </View>
              </View>
            );
          })}
        </View>
        <Legend />
      </Card>

      <Row style={{ alignItems: 'stretch' }}>
        <Stat value={st} label={`${plural(st, 'dia', 'dias')} de sequência`} />
        <Stat value={loadParts(vWeek).v} label={`${loadParts(vWeek).u} levantados na semana`} />
        <Stat value={s.sessions.length} label={`${plural(s.sessions.length, 'treino', 'treinos')} no total`} />
      </Row>

      {lastS ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}><T v="semi">Último treino</T><T v="smallMuted">{dshort(lastS.date)}</T></Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <T style={{ flex: 1 }} numberOfLines={1}>{lastS.name}</T>
            <T v="smallMuted">{`${fmtTime(lastS.sec)} · ${fmtLoad(lastS.volume)}`}</T>
          </Row>
        </Card>
      ) : null}
    </Screen>
  );
}
