import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { EXERCISES } from '@/data/catalog';
import { FigureCover } from '@/figure/Figure';
import { askPermission } from '@/notifications';
import { blankState, seedDemo, uid } from '@/store/model';
import { useStore } from '@/store/store';
import { Btn, Field, Row, Screen, T } from '@/ui/components';
import { fonts, useColors } from '@/ui/theme';

const HERO = EXERCISES.find((e) => e.id === 'agachamento-livre-barra')!;

export default function Welcome() {
  const { update } = useStore();
  const c = useColors();
  const [name, setName] = useState('');
  const [demo, setDemo] = useState(false);
  const [err, setErr] = useState('');
  const go = () => {
    const n = name.trim();
    if (!n) { setErr('Digite seu nome para continuar.'); return; }
    const now = Date.now();
    let st = { ...blankState(now), name: n };
    st = demo ? seedDemo(st, now) : { ...st, workouts: [{ id: uid(), name: 'Meu primeiro treino', items: [] }] };
    update(() => st);
    askPermission().catch(() => {});
    router.replace('/');
  };
  return (
    <Screen>
      <View style={{ gap: 22, paddingTop: 20 }}>
        <View style={{ width: 200, alignSelf: 'center', borderRadius: 100, overflow: 'hidden' }}>
          <FigureCover ex={HERO} />
        </View>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <T v="eyebrow">Bem-vindo ao</T>
          <T v="h1" style={{ fontSize: 46, lineHeight: 48 }}>Daily Maromba</T>
          <T v="muted" style={{ textAlign: 'center' }}>Seus treinos, cronômetros e evolução. Sem login: tudo fica salvo só no seu celular.</T>
        </View>
        <Field label="Como você quer ser chamado?" value={name} onChangeText={(t) => { setName(t); setErr(''); }} placeholder="Seu nome" maxLength={30} autoComplete="given-name" returnKeyType="done" onSubmitEditing={go} />
        {err ? <T v="small" style={{ color: c.bad }}>{err}</T> : null}
        <Pressable onPress={() => setDemo((d) => !d)} accessibilityRole="switch" accessibilityState={{ checked: demo }} accessibilityLabel="Preencher com dados de exemplo">
          <Row>
            <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Switch value={demo} trackColor={{ true: c.accent, false: c.line }} />
            </View>
            <T v="small" style={{ flex: 1 }}>Preencher com 8 semanas de dados de exemplo, para conhecer os relatórios (dá para apagar depois em Ajustes)</T>
          </Row>
        </Pressable>
        <Btn title="Começar" kind="primary" onPress={go} />
        <T v="smallMuted" style={{ textAlign: 'center' }}>Vamos pedir permissão para notificações: é assim que o app avisa “Cadê você?” nos dias de treino.</T>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.muted, textAlign: 'center' }}>
          {'Ao começar, você concorda com os '}
          <Text onPress={() => router.push('/termos')} accessibilityRole="link" style={{ color: c.accent, fontFamily: fonts.semi }}>Termos de uso</Text>
          {' e com a '}
          <Text onPress={() => router.push('/privacidade')} accessibilityRole="link" style={{ color: c.accent, fontFamily: fonts.semi }}>Política de privacidade</Text>
          {'. As orientações do app não substituem um profissional de saúde.'}
        </Text>
      </View>
    </Screen>
  );
}
