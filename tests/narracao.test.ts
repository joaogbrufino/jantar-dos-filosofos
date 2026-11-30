import { describe, expect, it } from 'vitest';
import { CENARIOS } from '../src/content/cenarios';
import { falaDoPasso } from '../src/content/narracao';
import { estadoInicial, executarSequencia } from '../src/engine';

describe('narração sincronizada com o passo', () => {
  for (const c of CENARIOS) {
    it(`${c.id}: a fala de cada passo descreve aquele passo`, () => {
      expect(falaDoPasso(c, estadoInicial(c.estrategia), null).passo).toBe(0);
      for (let n = 1; n <= c.turnos.length; n++) {
        const { estado, eventos } = executarSequencia(c.estrategia, c.turnos.slice(0, n));
        const fala = falaDoPasso(c, estado, eventos.at(-1) ?? null);
        expect(fala.passo).toBe(n);
        if (c.notas[n]) expect(fala.texto).toBe(c.notas[n]);
        else expect(fala.texto).toContain(`P${c.turnos[n - 1]}`);
        expect(fala.conclusao !== null).toBe(n === c.turnos.length);
      }
    });
  }

  it('a nota do último passo aparece junto com a conclusão', () => {
    const c = CENARIOS.find((x) => x.id === 'impasse')!;
    const { estado, eventos } = executarSequencia(c.estrategia, c.turnos);
    const fala = falaDoPasso(c, estado, eventos.at(-1)!);
    expect(fala.texto).toBe(c.notas[10]);
    expect(fala.conclusao).toBe(c.conclusao);
  });
});
