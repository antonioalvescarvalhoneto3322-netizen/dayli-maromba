import { ReactNode } from 'react';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { fonts, useColors } from './theme';

/** Tela rolável com o espaçamento padrão. */
export function Screen({ children, scroll = true, padTop = true }: { children: ReactNode; scroll?: boolean; padTop?: boolean }) {
  const c = useColors();
  const ins = useSafeAreaInsets();
  const inner = <View style={{ padding: 16, paddingTop: padTop ? ins.top + 14 : 16, gap: 16, paddingBottom: 28 }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{inner}</ScrollView> : inner}
    </View>
  );
}

export function T({ children, style, v = 'body', numberOfLines }: { children: ReactNode; style?: StyleProp<TextStyle>; v?: 'body' | 'small' | 'muted' | 'smallMuted' | 'semi' | 'eyebrow' | 'h1' | 'h2' | 'big'; numberOfLines?: number }) {
  const c = useColors();
  const base: Record<string, TextStyle> = {
    body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: c.ink },
    small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.ink },
    muted: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: c.muted },
    smallMuted: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.muted },
    semi: { fontFamily: fonts.semi, fontSize: 14, lineHeight: 19, color: c.ink },
    eyebrow: { fontFamily: fonts.semi, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: c.muted },
    h1: { fontFamily: fonts.display, fontSize: 34, lineHeight: 36, color: c.ink },
    h2: { fontFamily: fonts.displaySemi, fontSize: 22, lineHeight: 25, color: c.ink },
    big: { fontFamily: fonts.display, fontSize: 30, lineHeight: 32, color: c.ink, fontVariant: ['tabular-nums'] },
  };
  return <Text style={[base[v], style]} numberOfLines={numberOfLines}>{children}</Text>;
}

export function Row({ children, style, gap = 10, wrap }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Card({ children, style, flat }: { children: ReactNode; style?: StyleProp<ViewStyle>; flat?: boolean }) {
  const c = useColors();
  return (
    <View style={[{ backgroundColor: flat ? c.surface2 : c.surface, borderRadius: 14, borderWidth: flat ? 0 : 1, borderColor: c.line, padding: 14, gap: 10 }, style]}>
      {children}
    </View>
  );
}

type BtnProps = { title: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'soft'; icon?: IconName; small?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean; label?: string };
export function Btn({ title, onPress, kind = 'soft', icon, small, style, disabled, label }: BtnProps) {
  const c = useColors();
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.badSoft : kind === 'ghost' ? 'transparent' : c.surface2;
  const fg = kind === 'primary' ? c.accentInk : kind === 'danger' ? c.bad : c.ink;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label || title} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{
        backgroundColor: bg, borderRadius: small ? 10 : 12, minHeight: small ? 36 : 46, paddingHorizontal: small ? 12 : 16,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: kind === 'ghost' ? 1 : 0, borderColor: c.line,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      }, style]}
    >
      {icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: fonts.semi, fontSize: small ? 13 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function IconBtn({ name, onPress, label, filled }: { name: IconName; onPress: () => void; label: string; filled?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: 42, height: 42, borderRadius: 12, borderWidth: filled ? 0 : 1, borderColor: c.line, backgroundColor: filled ? c.accent : c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon name={name} size={20} color={filled ? c.accentInk : c.ink} />
    </Pressable>
  );
}

export function Chip({ label, on, onPress, disabled, style }: { label: string; on?: boolean; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on, disabled }} disabled={disabled} onPress={onPress}
      style={[{ borderRadius: 999, borderWidth: 1, borderColor: on ? c.ink : c.line, backgroundColor: on ? c.ink : c.surface, paddingHorizontal: 13, paddingVertical: 7, opacity: disabled ? 0.45 : 1 }, style]}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: on ? c.bg : c.ink, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export function Seg<K extends string>({ options, value, onChange }: { options: [K, string][]; value: K; onChange: (k: K) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: 12, padding: 3, gap: 3 }}>
      {options.map(([k, l]) => (
        <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: value === k }} onPress={() => onChange(k)}
          style={{ flex: 1, borderRadius: 9, paddingVertical: 9, alignItems: 'center', backgroundColor: value === k ? c.surface : 'transparent' }}>
          <Text style={{ fontFamily: fonts.semi, fontSize: 13, color: value === k ? c.ink : c.muted }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Tag({ label, tone = 'plain' }: { label: string; tone?: 'plain' | 'accent' | 'good' | 'bad' }) {
  const c = useColors();
  const bg = { plain: c.surface2, accent: c.accentSoft, good: c.goodSoft, bad: c.badSoft }[tone];
  const fg = { plain: c.muted, accent: c.accent, good: c.good, bad: c.bad }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: fg, fontFamily: fonts.semi, fontSize: 12 }}>{label}</Text>
    </View>
  );
}

export function Field({ label, style, ...p }: TextInputProps & { label?: string }) {
  const c = useColors();
  const input = (
    <TextInput placeholderTextColor={c.muted} accessibilityLabel={label} {...p}
      style={[{ borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, borderRadius: 12, paddingHorizontal: 12, minHeight: 46, color: c.ink, fontFamily: fonts.body, fontSize: 15 }, style]} />
  );
  if (!label) return input;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: fonts.semi, fontSize: 13, color: c.muted }}>{label}</Text>
      {input}
    </View>
  );
}

export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <Card style={{ flex: 1, gap: 2 }}>
      <T v="big" numberOfLines={1}>{value}</T>
      <T v="smallMuted">{label}</T>
    </Card>
  );
}

/** Folha inferior (bottom sheet) simples, funciona igual em Android, iOS e web. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const c = useColors();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: c.overlay }} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 20 + ins.bottom, gap: 12, maxHeight: '85%' }}>
          <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export type ConfirmState = { title: string; text: string; yes: string; run: () => void } | null;
export function Confirm({ state, onClose }: { state: ConfirmState; onClose: () => void }) {
  return (
    <Sheet visible={!!state} onClose={onClose}>
      {state ? (<>
        <T v="h2">{state.title}</T>
        <T v="muted">{state.text}</T>
        <Row>
          <Btn title="Cancelar" kind="ghost" onPress={onClose} style={{ flex: 1 }} />
          <Btn title={state.yes} kind="danger" onPress={() => { onClose(); state.run(); }} style={{ flex: 1 }} />
        </Row>
      </>) : null}
    </Sheet>
  );
}

/** Barra superior das telas empilhadas. */
export function TopBar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  const c = useColors();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: ins.top + 8, paddingBottom: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderBottomWidth: 1, borderColor: c.line }}>
      <IconBtn name="back" label="Voltar" onPress={onBack} />
      <Text style={{ flex: 1, fontFamily: fonts.semi, fontSize: 16, color: c.ink }} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

/** Rodapé fixo com ação principal. */
export function Footer({ children }: { children: ReactNode }) {
  const c = useColors();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ padding: 12, paddingHorizontal: 16, paddingBottom: 14 + ins.bottom, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.surface, flexDirection: 'row', gap: 10 }}>
      {children}
    </View>
  );
}
