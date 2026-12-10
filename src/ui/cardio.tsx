import { Text, View } from 'react-native';
import type { Exercise } from '@/data/catalog';
import { cardioElapsed, cardioExId, cardioName, CardioTimer, fmtDuration, fmtTime, uid } from '@/store/model';
import { useNow, useStore } from '@/store/store';
import { Btn, Card, Footer, Row, T } from './components';
import { fonts, useColors } from './theme';

/** Tipos de cardio do cronômetro além dos aparelhos do catálogo (Esteira, Bike, Escada e os criados pela pessoa). */
export const CARDIO_EXTRA = ['Corrida', 'Elíptico', 'Corda', 'Caminhada', 'Outro'];

/** Cronômetro de cardio do app (um só, guardado no estado: continua contando com o app fechado). */
export function useCardioTimer() {
  const { s, update, toast } = useStore();
  const ct: CardioTimer = s.cardioTimer ?? { type: 'Esteira', exId: 'esteira', acc: 0, run: null };
  const now = useNow(500, !!ct.run);
  const elapsed = cardioElapsed(ct, now);
  const set = (x: CardioTimer) => update((p) => ({ ...p, cardioTimer: x }));
  const exId = cardioExId(s, ct);
  /** Liga/pausa. Parado e zerado, passa a marcar o tipo informado (ex.: a tela da Bike liga o cronômetro da Bike). */
  const toggle = (type = ct.type, id = ct.exId) => {
    const t = Date.now();
    if (ct.run) set({ ...ct, acc: cardioElapsed(ct, t), run: null });
    else set(elapsed < 1 ? { type, exId: id, acc: 0, run: t } : { ...ct, run: t });
  };
  const reset = () => set({ ...ct, acc: 0, run: null });
  const save = () => {
    const sec = Math.round(cardioElapsed(ct, Date.now()));
    if (sec < 1) return;
    const type = cardioName(s, ct);
    update((p) => ({ ...p, cardio: [...p.cardio, { id: uid(), date: Date.now(), type, sec, ...(exId ? { exId } : {}) }], cardioTimer: { ...ct, acc: 0, run: null } }));
    toast(`${type}: ${fmtDuration(sec)} no relatório de cardio`);
  };
  const choose = (type: string, id?: string) => set({ ...ct, type, exId: id });
  return { ct, exId, name: cardioName(s, ct), elapsed, running: !!ct.run, idle: !ct.run && elapsed < 1, toggle, reset, save, choose };
}

/** Cronômetro grande da aba Timer. */
export function CardioClock() {
  const { name, elapsed, running, toggle, save, reset } = useCardioTimer();
  const has = elapsed >= 1;
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 16 }}>
      <T v="eyebrow">{`Cardio · ${name}`}</T>
      <T v="h1" style={{ fontSize: 76, lineHeight: 80, fontVariant: ['tabular-nums'] }}>{fmtTime(elapsed)}</T>
      <Row style={{ justifyContent: 'center' }}>
        <Btn title={running ? 'Pausar' : has ? 'Continuar' : 'Iniciar'} icon={running ? 'pause' : 'play'} kind="primary" style={{ minWidth: 130 }} onPress={() => toggle()} />
        {has ? <Btn title="Salvar" kind="ghost" onPress={save} /> : null}
        {has && !running ? <Btn title="Zerar" kind="ghost" onPress={reset} /> : null}
      </Row>
    </Card>
  );
}

/** Rodapé da tela de um aparelho de cardio: só o cronômetro (sem séries, repetições nem carga). */
export function CardioFooter({ ex }: { ex: Exercise }) {
  const c = useColors();
  const { ct, exId, name, elapsed, running, idle, toggle, reset, save } = useCardioTimer();
  const mine = idle || exId === ex.id || (!exId && ct.type === ex.name);
  if (!mine) {
    // o cronômetro está ocupado com outro cardio: não mistura os tempos
    return (
      <Footer>
        <View style={{ flex: 1, gap: 10 }}>
          <T v="small">{`O cronômetro está marcando ${name} (${fmtTime(elapsed)}). Salve ou zere esse tempo para marcar ${ex.name}.`}</T>
          <Row>
            <Btn title={`Salvar ${name}`} kind="primary" style={{ flex: 1 }} onPress={save} />
            <Btn title="Zerar" kind="ghost" onPress={reset} />
          </Row>
        </View>
      </Footer>
    );
  }
  const has = elapsed >= 1;
  return (
    <Footer>
      <View style={{ flex: 1, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T v="eyebrow">{running ? 'Marcando' : has ? 'Pausado' : 'Cronômetro'}</T>
            <Text style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 44, color: c.ink, fontVariant: ['tabular-nums'] }}>{fmtTime(has || running ? elapsed : 0)}</Text>
          </View>
          <Btn title={running ? 'Pausar' : has ? 'Continuar' : 'Iniciar'} icon={running ? 'pause' : 'play'} kind="primary" style={{ minWidth: 132 }} onPress={() => toggle(ex.name, ex.id)} />
        </Row>
        {has ? (
          <Row>
            <Btn title="Salvar no relatório" kind="soft" small style={{ flex: 1 }} onPress={save} />
            {!running ? <Btn title="Zerar" kind="ghost" small onPress={reset} /> : null}
          </Row>
        ) : null}
      </View>
    </Footer>
  );
}
