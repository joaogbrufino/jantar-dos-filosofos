import { useCallback, useMemo, useReducer } from 'react';
import { estadoInicial, executarSequencia, passo, type EstadoMesa, type Estrategia, type Evento } from '../engine';

/** Estado transitório da rodada. O progresso pedagógico fica separado (armazenamento.ts). */
export interface Rodada {
  estrategia: Estrategia;
  mesa: EstadoMesa;
  eventos: Evento[];
  turnos: number[];
  inspecionado: number;
  /** Passo do histórico sendo visualizado, ou null para o presente. */
  visualizando: number | null;
  /** Incrementa a cada reinício: descarta passos agendados de rodadas antigas. */
  geracao: number;
}

type Acao =
  | { tipo: 'reiniciar'; estrategia: Estrategia; turnos?: number[] }
  | { tipo: 'passo'; filosofo: number; geracao: number }
  | { tipo: 'inspecionar'; filosofo: number }
  | { tipo: 'visualizar'; passo: number | null };

function iniciar(estrategia: Estrategia, turnos: number[] = [], geracao = 0, inspecionado = 0): Rodada {
  const { estado, eventos } = executarSequencia(estrategia, turnos);
  return { estrategia, mesa: estado, eventos, turnos: [...turnos], inspecionado, visualizando: null, geracao };
}

function redutor(r: Rodada, a: Acao): Rodada {
  switch (a.tipo) {
    case 'reiniciar':
      return iniciar(a.estrategia, a.turnos, r.geracao + 1, r.inspecionado);
    case 'passo': {
      if (a.geracao !== r.geracao) return r; // passo atrasado de outra rodada
      const { estado, evento } = passo(r.mesa, a.filosofo);
      return {
        ...r,
        mesa: estado,
        eventos: [...r.eventos, evento],
        turnos: [...r.turnos, a.filosofo],
        visualizando: null,
      };
    }
    case 'inspecionar':
      return { ...r, inspecionado: a.filosofo };
    case 'visualizar':
      return { ...r, visualizando: a.passo !== null && a.passo >= r.mesa.passo ? null : a.passo };
  }
}

export function useSimulacao(estrategia: Estrategia, turnosIniciais: number[] = []) {
  const [rodada, despachar] = useReducer(redutor, undefined, () => iniciar(estrategia, turnosIniciais));

  /** Mesa exibida: o presente ou a reconstrução determinística de um passo anterior. */
  const mesaExibida = useMemo(() => {
    if (rodada.visualizando === null) return rodada.mesa;
    if (rodada.visualizando === 0) return estadoInicial(rodada.estrategia);
    return executarSequencia(rodada.estrategia, rodada.turnos.slice(0, rodada.visualizando)).estado;
  }, [rodada]);

  const eventosExibidos = useMemo(
    () => (rodada.visualizando === null ? rodada.eventos : rodada.eventos.slice(0, rodada.visualizando)),
    [rodada],
  );

  return {
    rodada,
    mesaExibida,
    eventosExibidos,
    ultimoEvento: eventosExibidos.at(-1) ?? null,
    reiniciar: useCallback((e: Estrategia, turnos?: number[]) => despachar({ tipo: 'reiniciar', estrategia: e, turnos }), []),
    darPasso: useCallback((filosofo: number, geracao: number) => despachar({ tipo: 'passo', filosofo, geracao }), []),
    inspecionar: useCallback((filosofo: number) => despachar({ tipo: 'inspecionar', filosofo }), []),
    visualizar: useCallback((p: number | null) => despachar({ tipo: 'visualizar', passo: p }), []),
  };
}

export type Simulacao = ReturnType<typeof useSimulacao>;
