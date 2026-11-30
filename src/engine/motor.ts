import { garfoDaInstrucao, garfosDe, PROGRAMAS } from './programas';
import {
  NUM_FILOSOFOS,
  type Estrategia,
  type EstadoMesa,
  type EstadoVisivel,
  type Evento,
  type Instrucao,
} from './tipos';

export function estadoInicial(estrategia: Estrategia): EstadoMesa {
  return {
    estrategia,
    donos: Array(NUM_FILOSOFOS).fill(null),
    filosofos: Array.from({ length: NUM_FILOSOFOS }, () => ({
      pc: 0,
      aguardando: null,
      ultimoResultado: null,
      refeicoes: 0,
      ultimaRefeicao: 0,
    })),
    passo: 0,
    refeicoesTotais: 0,
    passosDesdeRefeicao: 0,
    falhasDesdeRefeicao: 0,
    impasse: null,
  };
}

export function instrucaoAtual(estado: EstadoMesa, filosofo: number): Instrucao {
  return PROGRAMAS[estado.estrategia][estado.filosofos[filosofo].pc];
}

/** Filósofo bloqueado em lock() de um garfo ainda ocupado não é executável. */
export function estaBloqueado(estado: EstadoMesa, filosofo: number): boolean {
  const g = estado.filosofos[filosofo].aguardando;
  return g !== null && estado.donos[g] !== null && estado.donos[g] !== filosofo;
}

export function executaveis(estado: EstadoMesa): number[] {
  const lista: number[] = [];
  for (let i = 0; i < NUM_FILOSOFOS; i++) if (!estaBloqueado(estado, i)) lista.push(i);
  return lista;
}

/** Procura um ciclo no grafo "Pi aguarda Gj, que está com Pk". */
export function detectarCiclo(estado: EstadoMesa): number[] | null {
  const aresta = (i: number): number | null => {
    const g = estado.filosofos[i].aguardando;
    if (g === null) return null;
    const dono = estado.donos[g];
    return dono !== null && dono !== i ? dono : null;
  };
  for (let inicio = 0; inicio < NUM_FILOSOFOS; inicio++) {
    const visitados: number[] = [];
    let atual: number | null = inicio;
    while (atual !== null && !visitados.includes(atual)) {
      visitados.push(atual);
      atual = aresta(atual);
    }
    if (atual !== null && atual === inicio) return visitados;
  }
  return null;
}

/**
 * Executa um turno do filósofo: a instrução apontada pelo seu pc gera exatamente um evento.
 * Função pura: não altera o estado recebido.
 */
export function passo(anterior: EstadoMesa, filosofo: number): { estado: EstadoMesa; evento: Evento } {
  const estado: EstadoMesa = {
    ...anterior,
    donos: [...anterior.donos],
    filosofos: anterior.filosofos.map((f) => ({ ...f })),
  };
  const programa = PROGRAMAS[estado.estrategia];
  const f = estado.filosofos[filosofo];
  const instrucao = programa[f.pc];
  const avancar = () => {
    f.pc = (f.pc + 1) % programa.length;
  };
  estado.passo += 1;
  estado.passosDesdeRefeicao += 1;

  const garfo =
    instrucao.garfo !== undefined ? garfoDaInstrucao(estado.estrategia, filosofo, instrucao.garfo) : undefined;
  const evento: Evento = {
    passo: estado.passo,
    filosofo,
    instrucao: instrucao.id,
    acao: instrucao.acao,
    garfo,
    resultado: 'obteve',
    refeicoes: f.refeicoes,
  };

  switch (instrucao.acao) {
    case 'lock': {
      const g = garfo!;
      const dono = estado.donos[g];
      if (dono === null) {
        estado.donos[g] = filosofo;
        f.aguardando = null;
        evento.resultado = 'obteve';
        avancar();
      } else {
        evento.resultado = f.aguardando === g ? 'continua_aguardando' : 'aguarda';
        evento.donoDoGarfo = dono;
        f.aguardando = g;
      }
      break;
    }
    case 'tryLock': {
      const g = garfo!;
      const dono = estado.donos[g];
      if (dono === null) {
        estado.donos[g] = filosofo;
        evento.resultado = 'obteve';
        avancar();
      } else {
        evento.resultado = 'falhou';
        evento.donoDoGarfo = dono;
        estado.falhasDesdeRefeicao += 1;
        f.pc = instrucao.seFalhar!;
      }
      break;
    }
    case 'comer': {
      f.refeicoes += 1;
      f.ultimaRefeicao = estado.passo;
      estado.refeicoesTotais += 1;
      estado.passosDesdeRefeicao = 0;
      estado.falhasDesdeRefeicao = 0;
      evento.resultado = 'comeu';
      evento.refeicoes = f.refeicoes;
      avancar();
      break;
    }
    case 'unlock': {
      const g = garfo!;
      if (estado.donos[g] !== filosofo) {
        throw new Error(`Invariante violada: P${filosofo} tentou devolver G${g}, que não é dele.`);
      }
      estado.donos[g] = null;
      evento.resultado = 'devolveu';
      avancar();
      break;
    }
  }

  f.ultimoResultado = evento.resultado;
  estado.impasse = detectarCiclo(estado);
  if (estado.impasse) evento.impasse = estado.impasse;
  return { estado, evento };
}

/** Verifica as invariantes da seção 4.2 da especificação. Retorna a lista de violações. */
export function verificarInvariantes(estado: EstadoMesa): string[] {
  const erros: string[] = [];
  for (let i = 0; i < NUM_FILOSOFOS; i++) {
    const instr = instrucaoAtual(estado, i);
    const { primeiro, segundo } = garfosDe(estado.estrategia, i);
    const posse = estado.donos.filter((d) => d === i).length;
    if (posse > 2) erros.push(`P${i} segura mais de dois garfos.`);
    estado.donos.forEach((d, g) => {
      if (d === i && g !== primeiro && g !== segundo) erros.push(`P${i} segura G${g}, que não é adjacente.`);
    });
    if (instr.acao === 'comer' && (estado.donos[primeiro] !== i || estado.donos[segundo] !== i)) {
      erros.push(`P${i} vai comer sem os dois garfos.`);
    }
  }
  if (!estado.impasse && executaveis(estado).length === 0) {
    erros.push('Nenhum filósofo executável e nenhum ciclo detectado.');
  }
  return erros;
}

/** Reaplica uma lista de turnos a partir da mesa inicial. */
export function executarSequencia(estrategia: Estrategia, turnos: number[]) {
  let estado = estadoInicial(estrategia);
  const eventos: Evento[] = [];
  for (const p of turnos) {
    const r = passo(estado, p);
    estado = r.estado;
    eventos.push(r.evento);
  }
  return { estado, eventos };
}

export function estadoVisivel(estado: EstadoMesa, filosofo: number): EstadoVisivel {
  const f = estado.filosofos[filosofo];
  if (estaBloqueado(estado, filosofo)) return 'aguardando';
  if (f.ultimoResultado === 'falhou') return 'falhou';
  const instr = instrucaoAtual(estado, filosofo);
  if (instr.acao === 'comer') return 'comendo';
  if (instr.acao === 'unlock') return 'devolvendo';
  const segura = estado.donos.some((d) => d === filosofo);
  if (f.pc === 0 && !segura) return 'pensando';
  return 'tentando';
}

export function garfosEmPosse(estado: EstadoMesa, filosofo: number): number[] {
  return estado.donos.flatMap((d, g) => (d === filosofo ? [g] : []));
}
