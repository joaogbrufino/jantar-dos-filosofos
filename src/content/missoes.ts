import type { Estrategia } from '../engine';

export interface Opcao {
  texto: string;
  correta: boolean;
  comentario: string;
}

export type Etapa =
  | { tipo: 'texto'; titulo: string; texto: string }
  | { tipo: 'executar'; texto: string; turnos: number[] }
  | { tipo: 'escolha'; pergunta: string; previsao?: boolean; opcoes: Opcao[] }
  | {
      tipo: 'apontar';
      pergunta: string;
      alvo: { tipo: 'garfo' | 'filosofo'; id: number };
      dica: string;
      acerto: string;
    }
  | { tipo: 'reiniciar'; texto: string };

export interface Missao {
  id: string;
  numero: number;
  titulo: string;
  estrategia: Estrategia;
  objetivo: string;
  etapas: Etapa[];
}

export const MISSOES: Missao[] = [
  {
    id: 'impasse',
    numero: 1,
    titulo: 'Descubra o impasse',
    estrategia: 'ingenua',
    objetivo: 'Provoque uma espera circular e descubra quem segura o garfo que P0 espera.',
    etapas: [
      {
        tipo: 'texto',
        titulo: 'Estratégia Ingênua',
        texto:
          'Cada filósofo pega primeiro o garfo esquerdo e depois o direito, com lock(). O lock() é bloqueante: se o garfo estiver ocupado, a thread fica parada naquela linha até ele ser devolvido.',
      },
      {
        tipo: 'executar',
        texto: 'Avance dois passos e acompanhe P0 pegando os dois garfos. Repare na linha destacada no código.',
        turnos: [0, 0],
      },
      {
        tipo: 'executar',
        texto: 'Agora é a vez de P1. Ele começa pelo garfo esquerdo dele, G1.',
        turnos: [1],
      },
      {
        tipo: 'apontar',
        pergunta: 'P1 está parado. Clique no garfo que ele está esperando.',
        alvo: { tipo: 'garfo', id: 1 },
        dica: 'Veja a linha destacada no código de P1: qual garfo ele pediu?',
        acerto: 'Isso: G1 está com P0. Como lock() é bloqueante, P1 só avança quando P0 devolver G1.',
      },
      {
        tipo: 'reiniciar',
        texto: 'Agora vem o desafio. A mesa volta ao início, com os cinco garfos livres.',
      },
      {
        tipo: 'escolha',
        previsao: true,
        pergunta: 'Faça sua previsão: o que acontece se cada filósofo pegar o garfo esquerdo antes de alguém tentar o direito?',
        opcoes: [
          {
            texto: 'Todos comem, um de cada vez.',
            correta: false,
            comentario: 'Para comer é preciso segurar dois garfos. Conte quantos ficam livres depois que cada um pega um.',
          },
          {
            texto: 'Ninguém come: cada um espera o garfo que o vizinho segura.',
            correta: true,
            comentario: 'Boa previsão. Vamos conferir na mesa.',
          },
          {
            texto: 'Só P0 come, porque começou primeiro.',
            correta: false,
            comentario: 'P0 também precisa de G1. Quem vai pegar G1 antes de P0 tentar o segundo garfo?',
          },
        ],
      },
      {
        tipo: 'executar',
        texto: 'Avance os 10 turnos (ou use Executar): primeiro cada um pega o esquerdo, depois cada um tenta o direito.',
        turnos: [0, 1, 2, 3, 4, 0, 1, 2, 3, 4],
      },
      {
        tipo: 'apontar',
        pergunta: 'Impasse! Qual garfo P0 está esperando? Clique nele.',
        alvo: { tipo: 'garfo', id: 1 },
        dica: 'Inspecione P0: a linha destacada é direito.lock(). Qual é o garfo à direita de P0?',
        acerto: 'Isso: P0 espera G1, o garfo à direita dele.',
      },
      {
        tipo: 'apontar',
        pergunta: 'E quem segura G1? Clique no filósofo.',
        alvo: { tipo: 'filosofo', id: 1 },
        dica: 'Veja quem ainda segura G1 na mesa: o garfo fica na mão e na cor do dono.',
        acerto: 'Isso: P1 segura G1 e, por sua vez, espera G2.',
      },
      {
        tipo: 'texto',
        titulo: 'A cadeia fecha um círculo',
        texto:
          'P0 espera G1 (com P1) → P1 espera G2 (com P2) → P2 espera G3 (com P3) → P3 espera G4 (com P4) → P4 espera G0 (com P0). As quatro condições de Coffman estão presentes: exclusão mútua (um garfo, um dono), posse e espera (segura um e pede outro), não preempção (ninguém toma o garfo à força) e espera circular. Quebre qualquer uma e o impasse fica impossível. Atenção: a estratégia Ingênua pode travar, mas não trava sempre; com outra ordem de turnos, alguém come.',
      },
    ],
  },
  {
    id: 'parimpar',
    numero: 2,
    titulo: 'Quebre o círculo',
    estrategia: 'parimpar',
    objetivo: 'Repita os mesmos turnos com os ímpares invertendo a ordem e veja o círculo não se fechar.',
    etapas: [
      {
        tipo: 'texto',
        titulo: 'Estratégia Par/ímpar',
        texto:
          'Mesma mesa e mesma ordem de turnos da Missão 1. A única mudança: P1 e P3 (ímpares) pegam primeiro o garfo direito e depois o esquerdo. Todos continuam usando lock() bloqueante.',
      },
      {
        tipo: 'escolha',
        previsao: true,
        pergunta: 'Faça sua previsão: com a mesma ordem de turnos, o que muda?',
        opcoes: [
          {
            texto: 'Nada: o impasse acontece igual.',
            correta: false,
            comentario: 'Observe o turno de P1: ele vai pedir um garfo diferente do que pediu na Missão 1.',
          },
          {
            texto: 'Alguém consegue comer.',
            correta: true,
            comentario: 'Vamos ver quem e por quê.',
          },
          {
            texto: 'Ninguém consegue pegar nenhum garfo.',
            correta: false,
            comentario: 'Com os cinco garfos livres, o primeiro a pedir sempre consegue.',
          },
        ],
      },
      {
        tipo: 'executar',
        texto: 'Avance os dois primeiros turnos: P0 e depois P1.',
        turnos: [0, 1],
      },
      {
        tipo: 'apontar',
        pergunta: 'Qual garfo P1 pegou? Clique nele.',
        alvo: { tipo: 'garfo', id: 2 },
        dica: 'P1 é ímpar: no código, primeiro é o garfo direito dele.',
        acerto: 'Isso: G2. Na Missão 1, P1 tinha pegado G1. Esta é a primeira diferença entre as estratégias.',
      },
      {
        tipo: 'executar',
        texto: 'Continue com a mesma ordem de turnos até a primeira refeição terminar.',
        turnos: [2, 3, 4, 0, 1, 2, 3, 4, 0],
      },
      {
        tipo: 'escolha',
        pergunta: 'Por que o círculo de espera não se fechou?',
        opcoes: [
          {
            texto: 'Porque P0 foi mais rápido.',
            correta: false,
            comentario: 'Aqui não existe velocidade: a ordem de turnos foi idêntica à da Missão 1.',
          },
          {
            texto: 'Porque P1 disputou G2 com P2 logo no primeiro pedido; quem perdeu esperou sem segurar nada, e a cadeia não volta até P0.',
            correta: true,
            comentario:
              'Exato. Com a ordem invertida, dois vizinhos disputam o mesmo primeiro garfo. Quem perde não segura nada enquanto espera, então não existe um círculo completo de "segura um e espera o próximo".',
          },
          {
            texto: 'Porque os ímpares não usam lock().',
            correta: false,
            comentario: 'Eles usam lock() bloqueante, igual aos pares. Só a ordem dos garfos mudou.',
          },
        ],
      },
      {
        tipo: 'texto',
        titulo: 'Espera circular quebrada',
        texto:
          'Par/ímpar quebra a condição de espera circular de Coffman. Repare que P2 e P4 ainda esperaram: uma espera individual continua possível, mas o ciclo completo não.',
      },
    ],
  },
  {
    id: 'trylock',
    numero: 3,
    titulo: 'Solte e tente novamente',
    estrategia: 'trylock',
    objetivo: 'Veja uma tentativa falhar e preveja o que o filósofo faz com o garfo que já segura.',
    etapas: [
      {
        tipo: 'texto',
        titulo: 'Estratégia TryLock',
        texto:
          'Agora ninguém espera parado. tryLock() tenta pegar o garfo e responde na hora: true (conseguiu) ou false (falhou). Se falhar segurando um garfo, o filósofo devolve esse garfo antes de tentar de novo.',
      },
      {
        tipo: 'executar',
        texto: 'Avance dois passos: P0 tenta G0 e P1 tenta G1.',
        turnos: [0, 1],
      },
      {
        tipo: 'executar',
        texto: 'Agora P0 tenta o segundo garfo, G1.',
        turnos: [0],
      },
      {
        tipo: 'escolha',
        previsao: true,
        pergunta: 'A tentativa falhou e P0 ainda segura G0. O que P0 faz no próximo passo dele?',
        opcoes: [
          {
            texto: 'Fica parado esperando G1.',
            correta: false,
            comentario: 'Isso seria lock(). tryLock() nunca espera: devolve false e o programa segue.',
          },
          {
            texto: 'Devolve G0.',
            correta: true,
            comentario: 'O continue sai do try, e o bloco finally executa esquerdo.unlock().',
          },
          {
            texto: 'Tenta G1 de novo imediatamente.',
            correta: false,
            comentario: 'Antes de tentar de novo ele sai do try, e o finally devolve G0.',
          },
          {
            texto: 'Come com um garfo só.',
            correta: false,
            comentario: 'Só come quem segura os dois garfos.',
          },
        ],
      },
      {
        tipo: 'executar',
        texto: 'Avance o turno de P0 e confira.',
        turnos: [0],
      },
      {
        tipo: 'apontar',
        pergunta: 'Qual garfo ficou livre? Clique nele.',
        alvo: { tipo: 'garfo', id: 0 },
        dica: 'Veja a última ação: o que P0 acabou de devolver?',
        acerto: 'Isso: G0 está livre. Agora P4 também pode tentar pegá-lo.',
      },
      {
        tipo: 'escolha',
        pergunta: 'Se P0 tentar de novo logo em seguida, ele com certeza come?',
        opcoes: [
          {
            texto: 'Sim, agora os garfos estão livres.',
            correta: false,
            comentario: 'Veja quem ainda segura G1.',
          },
          {
            texto: 'Não: P1 ainda segura G1, então a nova tentativa pode falhar de novo.',
            correta: true,
            comentario: 'Exato. TryLock evita o impasse, mas não promete quando alguém vai comer.',
          },
        ],
      },
      {
        tipo: 'executar',
        texto: 'Por fim, dê a vez a P1. Ele consegue o segundo garfo?',
        turnos: [1],
      },
      {
        tipo: 'texto',
        titulo: 'Posse e espera quebrada',
        texto:
          'TryLock quebra a condição de posse e espera: ninguém fica bloqueado segurando um garfo. Mas não há promessa de progresso: se todos tentarem em sincronia, podem pegar, falhar e devolver para sempre sem ninguém comer (livelock). Experimente no laboratório: TryLock em ordem circular.',
      },
    ],
  },
];

/** Turnos já executados na mesa ao entrar na etapa `indice` (desde o último "reiniciar"). */
export function turnosAntesDaEtapa(missao: Missao, indice: number): number[] {
  let turnos: number[] = [];
  for (let k = 0; k < indice; k++) {
    const e = missao.etapas[k];
    if (e.tipo === 'reiniciar') turnos = [];
    if (e.tipo === 'executar') turnos = turnos.concat(e.turnos);
  }
  return turnos;
}
