import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, T, TopBar } from './components';
import { useColors } from './theme';

/** Tela de texto legal (Política de privacidade, Termos de uso): título, data e seções em cartões. */
export function LegalPage({ bar, title, updated, sections, also }: {
  bar: string;
  title: string;
  updated: string;
  sections: { title: string; body: string }[];
  /** Link para o outro documento, no fim da tela. */
  also: { label: string; href: '/termos' | '/privacidade' };
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title={bar} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 30 }}>
        <T v="h2">{title}</T>
        <T v="smallMuted">{`Última atualização: ${updated}`}</T>
        {sections.map((sec) => (
          <Card key={sec.title}>
            <T v="semi">{sec.title}</T>
            <T>{sec.body}</T>
          </Card>
        ))}
        <Btn title={also.label} kind="ghost" onPress={() => router.replace(also.href)} />
      </ScrollView>
    </View>
  );
}
