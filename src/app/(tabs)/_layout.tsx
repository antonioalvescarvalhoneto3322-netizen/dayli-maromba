import { Pressable, Text, View } from 'react-native';
import { Redirect, router, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { cardioElapsed, cardioName, fmtTime } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Icon, IconName } from '@/ui/icons';
import { fonts, useColors } from '@/ui/theme';

const TABS: [string, string, IconName][] = [
  ['index', 'Início', 'home'],
  ['treinos', 'Treinos', 'list'],
  ['catalogo', 'Catálogo', 'grid'],
  ['timer', 'Timer', 'timer'],
  ['relatorios', 'Relatórios', 'chart'],
];

export default function TabsLayout() {
  const { s } = useStore();
  const c = useColors();
  if (!s.name) return <Redirect href="/boas-vindas" />;
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.accent,
          tabBarInactiveTintColor: c.muted,
          tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
          tabBarLabelStyle: { fontFamily: fonts.semi, fontSize: 11 },
        }}
      >
        {TABS.map(([name, title, icon]) => (
          <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} color={String(color)} size={23} /> }} />
        ))}
      </Tabs>
      {s.active ? <ActiveBar /> : s.cardioTimer?.run ? <CardioBar /> : null}
    </View>
  );
}

/** Aparece quando há um treino em andamento (por exemplo, depois de fechar e abrir o app). */
function ActiveBar() {
  const { s } = useStore();
  const c = useColors();
  const now = useNow(1000);
  if (!s.active) return null;
  return (
    <Pressable onPress={() => router.push('/sessao')} accessibilityRole="button" accessibilityLabel="Voltar ao treino em andamento"
      style={{ position: 'absolute', left: 12, right: 12, bottom: 92, backgroundColor: c.ink, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name="play" size={18} color={c.bg} />
      <Text style={{ flex: 1, color: c.bg, fontFamily: fonts.semi }} numberOfLines={1}>{s.active.name}</Text>
      <Text style={{ color: c.bg, fontFamily: fonts.display, fontSize: 20, fontVariant: ['tabular-nums'] }}>{fmtTime((now - s.active.start) / 1000)}</Text>
    </Pressable>
  );
}

/** Cronômetro de cardio rodando (fora de um treino): leva à aba Timer para pausar e salvar. */
function CardioBar() {
  const { s } = useStore();
  const c = useColors();
  const now = useNow(1000);
  const path = usePathname();
  const ct = s.cardioTimer;
  if (!ct?.run || path === '/timer') return null; // na aba Timer o cronômetro já está na tela
  const name = cardioName(s, ct);
  return (
    <Pressable onPress={() => router.push('/timer')} accessibilityRole="button" accessibilityLabel={`Cronômetro de cardio: ${name}. Abrir o Timer`}
      style={{ position: 'absolute', left: 12, right: 12, bottom: 92, backgroundColor: c.ink, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name="timer" size={18} color={c.bg} />
      <Text style={{ flex: 1, color: c.bg, fontFamily: fonts.semi }} numberOfLines={1}>{`Cardio · ${name}`}</Text>
      <Text style={{ color: c.bg, fontFamily: fonts.display, fontSize: 20, fontVariant: ['tabular-nums'] }}>{fmtTime(cardioElapsed(ct, now))}</Text>
    </Pressable>
  );
}
