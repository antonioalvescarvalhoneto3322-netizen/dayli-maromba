import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'home' | 'list' | 'grid' | 'timer' | 'chart' | 'gear' | 'back' | 'close' | 'check' | 'plus' | 'play' | 'pause' | 'search' | 'moon' | 'trash';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  const s = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  let body: React.ReactNode;
  switch (name) {
    case 'home': body = <Path {...s} d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />; break;
    case 'list': body = <Path {...s} d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11" />; break;
    case 'grid': body = (<>
      <Rect {...s} x={3} y={3} width={7} height={7} rx={1.5} /><Rect {...s} x={14} y={3} width={7} height={7} rx={1.5} />
      <Rect {...s} x={3} y={14} width={7} height={7} rx={1.5} /><Rect {...s} x={14} y={14} width={7} height={7} rx={1.5} /></>); break;
    case 'timer': body = (<><Circle {...s} cx={12} cy={13} r={8} /><Path {...s} d="M12 9v4l2.5 2.5M9 2h6" /></>); break;
    case 'chart': body = <Path {...s} d="M4 20V10M10 20V4M16 20v-7M22 20H2" />; break;
    case 'gear': body = (<><Circle {...s} cx={12} cy={12} r={3} /><Path {...s} d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>); break;
    case 'back': body = <Path {...s} strokeWidth={2.4} d="M15 18l-6-6 6-6" />; break;
    case 'close': body = <Path {...s} strokeWidth={2.4} d="M6 6l12 12M18 6 6 18" />; break;
    case 'check': body = <Path {...s} strokeWidth={3} d="M5 12.5l4.5 4.5L19 7.5" />; break;
    case 'plus': body = <Path {...s} strokeWidth={2.4} d="M12 5v14M5 12h14" />; break;
    case 'play': body = <Path fill={color} d="M7 4.5v15l13-7.5z" />; break;
    case 'pause': body = (<><Rect fill={color} x={6} y={4.5} width={4} height={15} rx={1} /><Rect fill={color} x={14} y={4.5} width={4} height={15} rx={1} /></>); break;
    case 'search': body = (<><Circle {...s} cx={11} cy={11} r={7} /><Path {...s} d="m20 20-3.5-3.5" /></>); break;
    case 'moon': body = <Path {...s} d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />; break;
    case 'trash': body = <Path {...s} d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />; break;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
