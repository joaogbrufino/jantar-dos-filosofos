import type { EstadoMesa, Evento } from '../engine';
import type { Cenario } from './cenarios';
import { descreverEvento, dicaAtual } from './textos';

export interface Fala {
  /** Passo que a fala descreve (0 = antes de começar). Sempre igual ao passo exibido. */
  passo: number;
  texto: string;
  /** true quando é uma nota escrita para o cenário (momento-chave); false quando é a descrição do evento. */
  chave: boolean;
  /** Texto de conclusão, presente só no último passo. */
  conclusao: string | null;
}

/**
 * O que o narrador diz no passo exibido. A fala é sempre sobre este passo:
 * a nota do cenário, se houver, ou a descrição do evento que acabou de acontecer.
 * Assim o balão nunca fica mostrando um passo antigo.
 */
export function falaDoPasso(cenario: Cenario, mesa: EstadoMesa, evento: Evento | null): Fala {
  const passo = mesa.passo;
  const conclusao = passo >= cenario.turnos.length ? cenario.conclusao : null;
  if (passo === 0 || !evento) {
    return {
      passo: 0,
      texto: 'Olá! Pressione Reproduzir ou avance um passo de cada vez. Eu explico cada momento importante.',
      chave: false,
      conclusao: null,
    };
  }
  const nota = cenario.notas[passo];
  if (nota) return { passo, texto: nota, chave: true, conclusao };
  const dica = dicaAtual(evento, mesa);
  return { passo, texto: dica ? `${descreverEvento(evento)} ${dica}` : descreverEvento(evento), chave: false, conclusao };
}
