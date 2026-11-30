export const NUM_FILOSOFOS = 5;

export type Estrategia = 'ingenua' | 'parimpar' | 'trylock';

export type Acao = 'lock' | 'tryLock' | 'comer' | 'unlock';

export type Resultado =
  | 'obteve'
  | 'aguarda'
  | 'continua_aguardando'
  | 'falhou'
  | 'devolveu'
  | 'comeu';

/** Qual dos dois garfos do filósofo, na ordem em que a estratégia os pede. */
export type OrdemGarfo = 'primeiro' | 'segundo';

export interface Instrucao {
  /** Identificador estável (N1…N5, O1…O5, T1…T5), usado por blocos, Java e testes. */
  id: string;
  acao: Acao;
  garfo?: OrdemGarfo;
  /** Para tryLock: índice da instrução seguinte quando a tentativa falha. */
  seFalhar?: number;
}

export interface EstadoFilosofo {
  /** Índice da próxima instrução no programa da estratégia. */
  pc: number;
  /** Garfo pelo qual a thread está bloqueada em lock(), ou null. */
  aguardando: number | null;
  ultimoResultado: Resultado | null;
  refeicoes: number;
  /** Passo em que terminou a última refeição (0 = ainda não comeu). */
  ultimaRefeicao: number;
}

export interface EstadoMesa {
  estrategia: Estrategia;
  /** donos[g] = índice do filósofo que segura Gg, ou null se livre. */
  donos: (number | null)[];
  filosofos: EstadoFilosofo[];
  passo: number;
  refeicoesTotais: number;
  passosDesdeRefeicao: number;
  falhasDesdeRefeicao: number;
  /** Ciclo de espera bloqueante (lista de filósofos), ou null. */
  impasse: number[] | null;
}

export interface Evento {
  passo: number;
  filosofo: number;
  instrucao: string;
  acao: Acao;
  garfo?: number;
  resultado: Resultado;
  /** Dono do garfo quando a tentativa não teve sucesso. */
  donoDoGarfo?: number;
  /** Total de refeições do filósofo após o evento. */
  refeicoes: number;
  impasse?: number[];
}

/** Estado exibido ao aluno, derivado do pc e da posse. */
export type EstadoVisivel =
  | 'pensando'
  | 'tentando'
  | 'aguardando'
  | 'falhou'
  | 'comendo'
  | 'devolvendo';
