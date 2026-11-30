import {
  direito,
  esquerdo,
  type EstadoMesa,
  type EstadoVisivel,
  type Evento,
} from '../engine';

export const ROTULO_ESTADO: Record<EstadoVisivel, { icone: string; texto: string }> = {
  pensando: { icone: '💭', texto: 'Pensando' },
  tentando: { icone: '✋', texto: 'Tentando pegar' },
  aguardando: { icone: '⏳', texto: 'Aguardando' },
  falhou: { icone: '↩️', texto: 'Tentativa falhou' },
  comendo: { icone: '🍝', texto: 'Comendo' },
  devolvendo: { icone: '📤', texto: 'Devolvendo' },
};

export const ladoDoGarfo = (filosofo: number, garfo: number) =>
  garfo === esquerdo(filosofo) ? 'esquerdo' : garfo === direito(filosofo) ? 'direito' : '';

/** Frase factual, válida para sempre (usada no histórico). */
export function descreverEvento(e: Evento): string {
  const P = `P${e.filosofo}`;
  const G = e.garfo !== undefined ? `G${e.garfo}` : '';
  const dono = e.donoDoGarfo !== undefined ? `P${e.donoDoGarfo}` : '';
  switch (e.resultado) {
    case 'obteve':
      return e.acao === 'tryLock' ? `${P} tentou pegar ${G} com tryLock() e conseguiu.` : `${P} pegou ${G}.`;
    case 'aguarda':
      return `${P} tentou pegar ${G}. ${G} está com ${dono}, então ${P} ficou aguardando.`;
    case 'continua_aguardando':
      return `${P} continua aguardando ${G}, que segue com ${dono}.`;
    case 'falhou':
      return `${P} tentou pegar ${G}. ${G} está com ${dono}. A tentativa falhou.`;
    case 'comeu':
      return `${P} comeu (refeição nº ${e.refeicoes}).`;
    case 'devolveu':
      return `${P} devolveu ${G}.`;
  }
}

/** Dica que depende do estado atual: só aparece em "Última ação" enquanto for verdadeira. */
export function dicaAtual(e: Evento, mesa: EstadoMesa): string | null {
  if (e.resultado === 'devolveu' && e.garfo !== undefined && mesa.donos[e.garfo] === null) {
    const vizinhos = [e.garfo, (e.garfo + 4) % 5];
    const outro = vizinhos.find((v) => v !== e.filosofo);
    return `Agora P${outro} também pode tentar pegá-lo.`;
  }
  if (e.resultado === 'falhou' && mesa.passo === e.passo) {
    const segura = mesa.donos.flatMap((d, g) => (d === e.filosofo ? [`G${g}`] : []));
    if (segura.length > 0) return `${segura.join(' e ')} ainda está com P${e.filosofo}. A próxima instrução dele é devolvê-lo.`;
    return `P${e.filosofo} não segura nenhum garfo: no próximo turno ele tenta de novo.`;
  }
  if (e.resultado === 'aguarda' && mesa.impasse) {
    return 'Todos estão aguardando um garfo que o vizinho segura: impasse.';
  }
  return null;
}
