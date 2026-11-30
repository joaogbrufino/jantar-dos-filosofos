import { NUM_FILOSOFOS, type Estrategia, type Instrucao, type OrdemGarfo } from './tipos';

/** Garfo esquerdo de Pi é Gi; o direito é G((i+1) mod 5). */
export const esquerdo = (i: number) => i;
export const direito = (i: number) => (i + 1) % NUM_FILOSOFOS;

/** Ordem em que cada filósofo pede os garfos, conforme a estratégia. */
export function garfosDe(estrategia: Estrategia, i: number): { primeiro: number; segundo: number } {
  if (estrategia === 'parimpar' && i % 2 === 1) {
    return { primeiro: direito(i), segundo: esquerdo(i) };
  }
  return { primeiro: esquerdo(i), segundo: direito(i) };
}

export function garfoDaInstrucao(estrategia: Estrategia, i: number, ordem: OrdemGarfo): number {
  return garfosDe(estrategia, i)[ordem];
}

/**
 * Programas das três estratégias. A correspondência com o Java exibido está em
 * src/content/codigo.ts. pensar() não consome turno (é o estado visual do pc = 0).
 */
export const PROGRAMAS: Record<Estrategia, Instrucao[]> = {
  ingenua: [
    { id: 'N1', acao: 'lock', garfo: 'primeiro' },
    { id: 'N2', acao: 'lock', garfo: 'segundo' },
    { id: 'N3', acao: 'comer' },
    { id: 'N4', acao: 'unlock', garfo: 'segundo' },
    { id: 'N5', acao: 'unlock', garfo: 'primeiro' },
  ],
  parimpar: [
    { id: 'O1', acao: 'lock', garfo: 'primeiro' },
    { id: 'O2', acao: 'lock', garfo: 'segundo' },
    { id: 'O3', acao: 'comer' },
    { id: 'O4', acao: 'unlock', garfo: 'segundo' },
    { id: 'O5', acao: 'unlock', garfo: 'primeiro' },
  ],
  trylock: [
    // falha em T1: continue → volta a pensar sem segurar nada
    { id: 'T1', acao: 'tryLock', garfo: 'primeiro', seFalhar: 0 },
    // falha em T2: continue → o finally devolve o primeiro garfo (T5)
    { id: 'T2', acao: 'tryLock', garfo: 'segundo', seFalhar: 4 },
    { id: 'T3', acao: 'comer' },
    { id: 'T4', acao: 'unlock', garfo: 'segundo' },
    { id: 'T5', acao: 'unlock', garfo: 'primeiro' },
  ],
};

export const NOMES_ESTRATEGIA: Record<Estrategia, { curto: string; completo: string }> = {
  ingenua: { curto: 'Ingênua', completo: 'Ingênua — todos pegam o esquerdo e depois o direito' },
  parimpar: { curto: 'Par/ímpar', completo: 'Par/ímpar — ímpares invertem a ordem dos garfos' },
  trylock: { curto: 'TryLock', completo: 'TryLock — tenta sem bloquear e devolve se falhar' },
};
