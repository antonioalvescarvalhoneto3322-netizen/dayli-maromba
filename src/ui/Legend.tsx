import { View } from 'react-native';
import { Row, T } from './components';
import { useColors } from './theme';

/** Legenda dos dias: treinou, descanso, faltou. */
export function Legend() {
  const c = useColors();
  const item = (label: string, st: object) => (
    <Row gap={6}><View style={[{ width: 12, height: 12, borderRadius: 3 }, st]} /><T v="smallMuted">{label}</T></Row>
  );
  return (
    <Row gap={14} wrap>
      {item('Treinou', { backgroundColor: c.accent })}
      {item('Descanso', { backgroundColor: c.line })}
      {item('Faltou', { borderWidth: 1.5, borderColor: c.bad, backgroundColor: c.badSoft })}
    </Row>
  );
}
