/* Controla a notificação "Descanso terminado".
 *
 * Agendar a notificação é assíncrono: o id só chega depois de alguns milissegundos. Se a pessoa
 * tocar em "Pular" (ou marcar outra série) antes disso, ainda não há id para cancelar e a
 * notificação antiga dispararia mesmo assim. Aqui cada agendamento recebe um número de geração;
 * quando o id chega e a geração já mudou, a notificação recém-criada é cancelada na hora.
 * Assim existe no máximo UMA notificação de descanso agendada, sempre a do descanso atual. */

export type ScheduleFn = (seconds: number) => Promise<string | undefined>;
export type CancelFn = (id?: string) => Promise<void> | void;

export class RestNotifier {
  private gen = 0;
  private current: string | undefined;

  constructor(private readonly schedule: ScheduleFn, private readonly cancel: CancelFn) {}

  /** Agenda a notificação, substituindo a anterior. Resolve com o id, ou undefined se o
   * descanso foi cancelado/substituído antes de o agendamento terminar. */
  async start(seconds: number): Promise<string | undefined> {
    this.stop();
    const mine = this.gen;
    let id: string | undefined;
    try {
      id = await this.schedule(seconds);
    } catch {
      return undefined;
    }
    if (mine !== this.gen) {
      // cancelado enquanto agendava: não deixa notificação residual
      this.safeCancel(id);
      return undefined;
    }
    this.current = id;
    return id;
  }

  /** Cancela a notificação atual (e, se informado, um id salvo de uma execução anterior do app). */
  stop(persistedId?: string) {
    this.gen++;
    const ids = new Set([this.current, persistedId].filter((x): x is string => !!x));
    this.current = undefined;
    ids.forEach((id) => this.safeCancel(id));
  }

  private safeCancel(id?: string) {
    if (!id) return;
    try {
      Promise.resolve(this.cancel(id)).catch(() => {});
    } catch {
      // cancelar é melhor-esforço
    }
  }
}
