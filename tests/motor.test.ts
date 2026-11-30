import { describe, expect, it } from 'vitest';
import {
  estadoInicial,
  executarSequencia,
  passo,
  proximoAleatorio,
  proximoCircular,
  verificarInvariantes,
  type Estrategia,
  type Evento,
} from '../src/engine';
import { CENARIOS } from '../src/content/cenarios';

/** Resumo compacto de um evento para comparar com as sequências da especificação (seção 4.7). */
const r = (e: Evento) =>
  `${e.passo} P${e.filosofo} ${e.instrucao} ${e.resultado}` +
  (e.garfo !== undefined ? ` G${e.garfo}` : '') +
  (e.donoDoGarfo !== undefined ? ` (com P${e.donoDoGarfo})` : '');

function executarComInvariantes(estrategia: Estrategia, turnos: number[]) {
  let estado = estadoInicial(estrategia);
  const eventos: Evento[] = [];
  for (const p of turnos) {
    const res = passo(estado, p);
    estado = res.estado;
    eventos.push(res.evento);
    expect(verificarInvariantes(estado), `invariantes no passo ${estado.passo}`).toEqual([]);
  }
  return { estado, eventos };
}

const RODADA = [0, 1, 2, 3, 4, 0, 1, 2, 3, 4];

describe('Sequências de referência (spec 4.7)', () => {
  it('A · Ingênua com impasse', () => {
    const { estado, eventos } = executarComInvariantes('ingenua', RODADA);
    expect(eventos.map(r)).toEqual([
      '1 P0 N1 obteve G0',
      '2 P1 N1 obteve G1',
      '3 P2 N1 obteve G2',
      '4 P3 N1 obteve G3',
      '5 P4 N1 obteve G4',
      '6 P0 N2 aguarda G1 (com P1)',
      '7 P1 N2 aguarda G2 (com P2)',
      '8 P2 N2 aguarda G3 (com P3)',
      '9 P3 N2 aguarda G4 (com P4)',
      '10 P4 N2 aguarda G0 (com P0)',
    ]);
    expect(eventos.slice(0, 9).every((e) => !e.impasse)).toBe(true);
    expect(eventos[9].impasse).toEqual([0, 1, 2, 3, 4]);
    expect(estado.impasse).toEqual([0, 1, 2, 3, 4]);
    expect(proximoCircular(estado, 4)).toBeNull();
  });

  it('B · Par/ímpar com os mesmos turnos e mais P0', () => {
    const { estado, eventos } = executarComInvariantes('parimpar', [...RODADA, 0]);
    expect(eventos.map(r)).toEqual([
      '1 P0 O1 obteve G0',
      '2 P1 O1 obteve G2',
      '3 P2 O1 aguarda G2 (com P1)',
      '4 P3 O1 obteve G4',
      '5 P4 O1 aguarda G4 (com P3)',
      '6 P0 O2 obteve G1',
      '7 P1 O2 aguarda G1 (com P0)',
      '8 P2 O1 continua_aguardando G2 (com P1)',
      '9 P3 O2 obteve G3',
      '10 P4 O1 continua_aguardando G4 (com P3)',
      '11 P0 O3 comeu',
    ]);
    expect(eventos.some((e) => e.impasse)).toBe(false);
    expect(estado.refeicoesTotais).toBe(1);
  });

  it('B · a primeira diferença em relação à Ingênua é o passo 2 (P1)', () => {
    const a = executarSequencia('ingenua', RODADA).eventos;
    const b = executarSequencia('parimpar', RODADA).eventos;
    const primeira = a.findIndex((e, k) => e.garfo !== b[k].garfo || e.resultado !== b[k].resultado);
    expect(primeira).toBe(1);
    expect(b[1].filosofo).toBe(1);
  });

  it('C · TryLock com devolução', () => {
    const { eventos } = executarComInvariantes('trylock', [0, 1, 0]);
    expect(eventos.map(r)).toEqual(['1 P0 T1 obteve G0', '2 P1 T1 obteve G1', '3 P0 T2 falhou G1 (com P1)']);
    // pausa após a falha: G0 continua com P0 e a próxima instrução de P0 é T5
    const depoisDaFalha = executarSequencia('trylock', [0, 1, 0]).estado;
    expect(depoisDaFalha.donos[0]).toBe(0);
    expect(depoisDaFalha.filosofos[0].pc).toBe(4);
    expect(depoisDaFalha.impasse).toBeNull();

    const resto = executarComInvariantes('trylock', [0, 1, 0, 0, 1]).eventos.slice(3).map(r);
    expect(resto).toEqual(['4 P0 T5 devolveu G0', '5 P1 T2 obteve G2']);
  });

  it('D · Ingênua sem impasse', () => {
    const { estado, eventos } = executarComInvariantes('ingenua', [0, 0, 0, 0, 0]);
    expect(eventos.map(r)).toEqual([
      '1 P0 N1 obteve G0',
      '2 P0 N2 obteve G1',
      '3 P0 N3 comeu',
      '4 P0 N4 devolveu G1',
      '5 P0 N5 devolveu G0',
    ]);
    expect(estado.donos.every((d) => d === null)).toBe(true);
    expect(estado.refeicoesTotais).toBe(1);
  });

  it('E · Aquecimento da Missão 1', () => {
    const { eventos } = executarComInvariantes('ingenua', [0, 0, 1]);
    expect(eventos.map(r)).toEqual(['1 P0 N1 obteve G0', '2 P0 N2 obteve G1', '3 P1 N1 aguarda G1 (com P0)']);
  });

  it('F · TryLock em ordem circular repete a cada 15 passos sem refeição', () => {
    const turnos = Array.from({ length: 30 }, (_, k) => k % 5);
    const { estado, eventos } = executarComInvariantes('trylock', turnos);
    expect(estado.refeicoesTotais).toBe(0);
    expect(estado.falhasDesdeRefeicao).toBe(10);
    expect(eventos.some((e) => e.impasse)).toBe(false);
    expect(eventos.slice(15).map((e) => [e.filosofo, e.instrucao, e.resultado])).toEqual(
      eventos.slice(0, 15).map((e) => [e.filosofo, e.instrucao, e.resultado]),
    );
    expect(estado.donos.every((d) => d === null)).toBe(true);
  });
});

describe('Regras do motor', () => {
  it('passo() não altera o estado recebido', () => {
    const inicial = estadoInicial('ingenua');
    const copia = JSON.stringify(inicial);
    passo(inicial, 0);
    expect(JSON.stringify(inicial)).toBe(copia);
  });

  it('falha de tryLock nunca é impasse e mantém o filósofo executável', () => {
    const { estado } = executarSequencia('trylock', [0, 1, 2, 3, 4, 0, 1, 2, 3, 4]);
    expect(estado.impasse).toBeNull();
    expect(proximoCircular(estado, 4)).toBe(0);
  });

  it('Par/ímpar nunca chega a impasse em 2000 passos aleatórios', () => {
    for (const semente of [1, 7, 42, 1234, 99999]) {
      let estado = estadoInicial('parimpar');
      for (let k = 0; k < 2000; k++) {
        const p = proximoAleatorio(estado, semente);
        expect(p).not.toBeNull();
        estado = passo(estado, p!).estado;
        expect(estado.impasse).toBeNull();
        expect(verificarInvariantes(estado)).toEqual([]);
      }
      expect(estado.refeicoesTotais).toBeGreaterThan(0);
    }
  });

  it('mesma semente produz o mesmo histórico (reprodutibilidade)', () => {
    const rodar = (semente: number) => {
      let estado = estadoInicial('ingenua');
      const ids: string[] = [];
      for (let k = 0; k < 200; k++) {
        const p = proximoAleatorio(estado, semente);
        if (p === null) break;
        const res = passo(estado, p);
        estado = res.estado;
        ids.push(r(res.evento));
      }
      return ids;
    };
    expect(rodar(31337)).toEqual(rodar(31337));
  });

  it('Ingênua pode terminar refeições com alguma semente aleatória', () => {
    let alguma = false;
    for (let semente = 1; semente <= 50 && !alguma; semente++) {
      let estado = estadoInicial('ingenua');
      for (let k = 0; k < 100; k++) {
        const p = proximoAleatorio(estado, semente);
        if (p === null) break;
        estado = passo(estado, p).estado;
      }
      if (estado.refeicoesTotais > 0) alguma = true;
    }
    expect(alguma).toBe(true);
  });
});

describe('Simulações prontas', () => {
  for (const c of CENARIOS) {
    it(`${c.id}: roda sem violar invariantes e termina como esperado`, () => {
      const { estado } = executarComInvariantes(c.estrategia, c.turnos);
      if (c.desfecho === 'impasse') expect(estado.impasse).not.toBeNull();
      if (c.desfecho === 'refeicao') expect(estado.refeicoesTotais).toBeGreaterThan(0);
      if (c.desfecho === 'livelock') expect(estado.refeicoesTotais).toBe(0);
      for (const p of Object.keys(c.notas).map(Number)) expect(p).toBeLessThanOrEqual(c.turnos.length);
    });
  }
});

describe('Saciedade', () => {
  it('registra o passo da última refeição de cada filósofo', () => {
    const { estado } = executarSequencia('ingenua', [0, 0, 0, 0, 0, 1, 1, 1]);
    expect(estado.filosofos[0].ultimaRefeicao).toBe(3);
    expect(estado.filosofos[1].ultimaRefeicao).toBe(8);
    expect(estado.filosofos[2].ultimaRefeicao).toBe(0);
  });
});
