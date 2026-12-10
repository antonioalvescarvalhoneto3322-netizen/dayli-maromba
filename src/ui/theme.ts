import { useColorScheme } from 'react-native';

const light = {
  bg: '#EEF1F6', surface: '#FFFFFF', surface2: '#F5F7FB', ink: '#121827', muted: '#5B6579', line: '#DDE2EC',
  accent: '#2650E0', accentInk: '#FFFFFF', accentSoft: '#E3E9FD',
  good: '#14915A', goodSoft: '#DCF3E7', bad: '#C92A36', badSoft: '#FBE3E5', overlay: 'rgba(8,12,22,0.45)',
  // ilustrações
  'fig-bg': '#EEF1F6', 'fig-skin': '#ECD6C3', 'fig-skin2': '#CFB5A1', 'fig-line': '#2D3446', 'fig-shirt': '#2650E0',
  'fig-shorts': '#232A3B', 'fig-shoe': '#232A3B', 'fig-metal': '#4F5767', 'fig-plate': '#A4ACBA', 'fig-equip': '#BCC4D2',
  'fig-band': '#12A26A', 'fig-band2': '#5AA8EA', 'fig-pack': '#E0A03A', 'fig-pad': '#7A5C49', 'fig-floor': '#C6CCD7',
  'fig-track': '#E0303A', muscle: '#E0303A', muscle2: '#F2A3A8',
  'fig-hair': '#3A2A22', 'fig-shadow': 'rgba(20,28,45,0.13)', 'fig-screen': '#1E2A44', 'fig-belt': '#2B3245',
};
export type Colors = typeof light;

const dark: Colors = {
  bg: '#0B0F19', surface: '#151B29', surface2: '#1B2334', ink: '#EDF0F7', muted: '#9AA4B8', line: '#283147',
  accent: '#7091FF', accentInk: '#0B0F19', accentSoft: '#1F2A4D',
  good: '#3FCF8E', goodSoft: '#143326', bad: '#FF6B74', badSoft: '#3A1A20', overlay: 'rgba(0,0,0,0.6)',
  'fig-bg': '#1B2334', 'fig-skin': '#D9C0AD', 'fig-skin2': '#A58F7F', 'fig-line': '#0C111C', 'fig-shirt': '#4D6FF0',
  'fig-shorts': '#39425A', 'fig-shoe': '#0C111C', 'fig-metal': '#8C96A8', 'fig-plate': '#5C667A', 'fig-equip': '#3A455D',
  'fig-band': '#2CCF8A', 'fig-band2': '#6FB6F0', 'fig-pack': '#D99A35', 'fig-pad': '#8D6B56', 'fig-floor': '#34405A',
  'fig-track': '#FF4A52', muscle: '#FF4A52', muscle2: '#8F3A40',
  'fig-hair': '#120C0A', 'fig-shadow': 'rgba(0,0,0,0.28)', 'fig-screen': '#0E1526', 'fig-belt': '#141A28',
};

export const fonts = {
  display: 'BarlowCondensed_700Bold',
  displaySemi: 'BarlowCondensed_600SemiBold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
export function useIsDark() {
  return useColorScheme() === 'dark';
}
export const palettes = { light, dark };
