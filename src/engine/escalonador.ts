import { executaveis } from './motor';
import { NUM_FILOSOFOS, type EstadoMesa } from './tipos';

export type ModoEscalonador = 'circular' | 'aleatorio';

/**
 * Escalonador didático. Não representa o escalonador da JVM: serve apenas para
 * produzir ordens de turnos reproduzíveis em sala.
 */
export function proximoCircular(estado: EstadoMesa, ultimo: number | null): number | null {
  const candidatos = executaveis(estado);
  if (candidatos.length === 0) return null;
  const inicio = ultimo === null ? 0 : (ultimo + 1) % NUM_FILOSOFOS;
  for (let k = 0; k < NUM_FILOSOFOS; k++) {
    const i = (inicio + k) % NUM_FILOSOFOS;
    if (candidatos.includes(i)) return i;
  }
  return null;
}

/** mulberry32: gerador pseudoaleatório pequeno e determinístico. */
function mulberry32(semente: number): number {
  let t = (semente + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** O k-ésimo sorteio depende só da semente e do número do passo: mesma semente, mesmo histórico. */
export function proximoAleatorio(estado: EstadoMesa, semente: number): number | null {
  const candidatos = executaveis(estado);
  if (candidatos.length === 0) return null;
  const r = mulberry32(semente ^ Math.imul(estado.passo + 1, 0x9e3779b1));
  return candidatos[Math.floor(r * candidatos.length)];
}

export function novaSemente(): number {
  return Math.floor(Math.random() * 90000) + 10000;
}
