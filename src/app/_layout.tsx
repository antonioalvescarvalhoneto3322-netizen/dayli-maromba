import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, useFonts } from '@expo-google-fonts/barlow-condensed';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { setupNotifications } from '@/notifications';
import { StoreProvider, useStore } from '@/store/store';
import { fonts, useColors, useIsDark } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_700Bold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  useEffect(() => {
    setupNotifications().catch(() => {});
  }, []);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Navigation />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Navigation() {
  const c = useColors();
  const dark = useIsDark();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line, primary: c.accent } };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="boas-vindas" options={{ gestureEnabled: false }} />
        <Stack.Screen name="sessao" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="novo-exercicio" options={{ presentation: 'modal' }} />
      </Stack>
      <Overlays />
    </ThemeProvider>
  );
}

/** Mensagens rápidas (toast) e o aviso "Cadê você?" dentro do app. */
function Overlays() {
  const { toastMsg, banner, showBanner } = useStore();
  const c = useColors();
  const ins = useSafeAreaInsets();
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => showBanner(null), 7000);
    return () => clearTimeout(t);
  }, [banner, showBanner]);
  return (
    <>
      {banner ? (
        <Pressable onPress={() => showBanner(null)} accessibilityRole="alert" accessibilityLabel={`${banner.title}. ${banner.body}`}
          style={{ position: 'absolute', top: ins.top + 8, left: 10, right: 10, backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
          <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: c.accentInk, fontFamily: fonts.display, fontSize: 18 }}>DM</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: c.ink }}>{banner.title}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 13, color: c.ink }}>{banner.body}</Text>
          </View>
        </Pressable>
      ) : null}
      {toastMsg ? (
        <View pointerEvents="none" style={{ position: 'absolute', bottom: ins.bottom + 96, left: 0, right: 0, alignItems: 'center' }}>
          <View style={{ backgroundColor: c.ink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ color: c.bg, fontFamily: fonts.semi, fontSize: 13 }}>{toastMsg}</Text>
          </View>
        </View>
      ) : null}
    </>
  );
}
