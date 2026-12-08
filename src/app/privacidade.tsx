import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from '@/data/privacy';
import { Card, T, TopBar } from '@/ui/components';
import { useColors } from '@/ui/theme';

export default function Privacy() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar title="Privacidade" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 30 }}>
        <T v="h2">Política de privacidade</T>
        <T v="smallMuted">{`Atualizada em ${PRIVACY_UPDATED}`}</T>
        {PRIVACY_SECTIONS.map((sec) => (
          <Card key={sec.title}>
            <T v="semi">{sec.title}</T>
            <T>{sec.body}</T>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
