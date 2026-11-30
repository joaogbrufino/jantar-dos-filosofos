import type { Estrategia } from '../engine';

/** Simulação pronta: estratégia + ordem de turnos fixa, com narração por passo. */
export interface Cenario {
  id: string;
  titulo: string;
  estrategia: Estrategia;
  resumo: string;
  /** Resultado esperado, para o cartão da galeria. */
  desfecho: 'impasse' | 'refeicao' | 'livelock';
  turnos: number[];
  observar: string[];
  /** Nota exibida quando a simulação chega ao passo indicado. */
  notas: Record<number, string>;
  conclusao: string;
}

const RODADA = [0, 1, 2, 3, 4, 0, 1, 2, 3, 4];

export const CENARIOS: Cenario[] = [
  {
    id: 'impasse',
    titulo: 'Impasse na estratégia Ingênua',
    estrategia: 'ingenua',
    desfecho: 'impasse',
    resumo: 'Cada filósofo pega o garfo esquerdo antes de alguém tentar o direito. Ninguém consegue comer.',
    turnos: RODADA,
    observar: [
      'Nos passos 1 a 5, cada filósofo fica com exatamente um garfo.',
      'A partir do passo 6, cada lock() encontra o garfo ocupado e a thread para na linha.',
      'As linhas tracejadas mostram qual garfo cada um quer. No passo 10 elas fecham um círculo.',
    ],
    notas: {
      1: 'P0 executa esquerdo.lock() e pega G0.',
      5: 'Todos seguram um garfo. Não sobrou nenhum livre na mesa.',
      6: 'P0 pede G1, que está com P1. lock() é bloqueante: P0 para nesta linha.',
      10: 'P4 pede G0, que está com P0. O ciclo de espera fechou: impasse.',
    },
    conclusao:
      'As quatro condições de Coffman estão presentes: exclusão mútua, posse e espera, não preempção e espera circular. A estratégia Ingênua pode travar, mas não trava sempre: veja a simulação “Ingênua sem impasse”.',
  },
  {
    id: 'sem-impasse',
    titulo: 'Ingênua sem impasse',
    estrategia: 'ingenua',
    desfecho: 'refeicao',
    resumo: 'Mesmo código da simulação anterior, outra ordem de turnos: P0 come e devolve antes de P1 começar.',
    turnos: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
    observar: [
      'P0 recebe cinco turnos seguidos: pega G0, pega G1, come e devolve os dois.',
      'Quando P1 começa, G1 já está livre de novo.',
      'O deadlock depende da ordem dos turnos, não só do código.',
    ],
    notas: {
      2: 'P0 segura os dois garfos ao seu lado e pode comer.',
      3: 'Refeição concluída. A seguir, o bloco finally devolve os garfos.',
      5: 'P0 devolveu G0. A mesa voltou a ter os cinco garfos livres.',
      8: 'P1 comeu usando G1 e G2.',
    },
    conclusao:
      'O mesmo programa pode travar ou não, conforme o escalonamento. Por isso “funcionou no teste” não prova que o código está livre de deadlock.',
  },
  {
    id: 'parimpar',
    titulo: 'Par/ímpar quebra o círculo',
    estrategia: 'parimpar',
    desfecho: 'refeicao',
    resumo: 'Mesma ordem de turnos do impasse, mas P1 e P3 pegam primeiro o garfo direito.',
    turnos: [...RODADA, 0],
    observar: [
      'No passo 2, P1 pega G2 em vez de G1: é a primeira diferença em relação à Ingênua.',
      'P2 e P4 esperam sem segurar nenhum garfo.',
      'No passo 6, G1 está livre e P0 consegue comer.',
    ],
    notas: {
      2: 'P1 é ímpar: o primeiro garfo dele é o direito, G2.',
      3: 'P2 disputa G2 com P1, perde e espera sem segurar nada.',
      6: 'G1 continua livre: P0 pega o segundo garfo e pode comer.',
      11: 'P0 terminou a refeição. Nenhum ciclo de espera se formou.',
    },
    conclusao:
      'Inverter a ordem nos ímpares quebra a condição de espera circular. Esperas individuais continuam possíveis, mas o ciclo completo não.',
  },
  {
    id: 'trylock',
    titulo: 'TryLock: solta e tenta de novo',
    estrategia: 'trylock',
    desfecho: 'refeicao',
    resumo: 'P0 consegue o primeiro garfo, falha no segundo e devolve o que segurava em vez de esperar.',
    turnos: [0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0],
    observar: [
      'No passo 3, tryLock() devolve false: a tentativa falha, mas a thread não para.',
      'No passo 4, o finally devolve G0. A falha e a devolução são passos separados.',
      'Depois que P1 come e devolve, a nova tentativa de P0 dá certo.',
    ],
    notas: {
      3: 'tryLock() em G1 falhou. Repare: G0 ainda está com P0.',
      4: 'O continue saiu do try e o finally executou esquerdo.unlock(): G0 está livre.',
      5: 'P1 conseguiu G2 e agora segura os dois garfos.',
      8: 'P1 devolveu G1. Agora P0 pode tentar de novo.',
      11: 'Na segunda tentativa, P0 comeu.',
    },
    conclusao:
      'TryLock quebra a condição de posse e espera: ninguém fica bloqueado segurando um garfo. Mas não há promessa de quando alguém vai comer.',
  },
  {
    id: 'livelock',
    titulo: 'TryLock em sincronia: livelock',
    estrategia: 'trylock',
    desfecho: 'livelock',
    resumo: 'Todos tentam ao mesmo tempo, falham, devolvem e recomeçam. Muita atividade e nenhuma refeição.',
    turnos: Array.from({ length: 30 }, (_, k) => k % 5),
    observar: [
      'Ninguém fica parado: cada passo é uma tentativa ou uma devolução.',
      'No passo 15, a mesa volta exatamente ao estado inicial.',
      'O contador de tentativas falhas sobe e o de refeições continua em zero.',
    ],
    notas: {
      5: 'Cada filósofo segura o garfo esquerdo.',
      10: 'Todos falharam no segundo garfo. Nenhum está bloqueado.',
      15: 'Todos devolveram. A mesa voltou ao início e o ciclo vai se repetir.',
      30: 'Dois ciclos completos, 30 passos, nenhuma refeição.',
    },
    conclusao:
      'Isto não é deadlock: ninguém está parado. É livelock, atividade sem progresso. Quebrar a simetria resolve. Na simulação livre, use o escalonador aleatório.',
  },
];
