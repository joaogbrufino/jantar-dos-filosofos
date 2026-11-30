import { useState } from 'react';
import { executarSequencia, NOMES_ESTRATEGIA, type Estrategia, type Evento } from '../engine';
import { descreverEvento } from '../content/textos';

interface Props {
  estrategia: Estrategia;
  turnos: number[];
  eventos: Evento[];
}

const TODAS: Estrategia[] = ['ingenua', 'parimpar', 'trylock'];

const diferentes = (a?: Evento, b?: Evento) =>
  !a || !b || a.instrucao.slice(1) !== b.instrucao.slice(1) || a.garfo !== b.garfo || a.resultado !== b.resultado;

/** Reaplica a mesma lista de turnos com outra estratégia e destaca a primeira diferença. */
export default function Comparacao({ estrategia, turnos, eventos }: Props) {
  const outras = TODAS.filter((e) => e !== estrategia);
  const [outra, setOutra] = useState<Estrategia>(outras[0]);
  const alvo = outras.includes(outra) ? outra : outras[0];

  if (turnos.length === 0) {
    return <p className="vazio">Execute alguns passos para comparar a mesma sequência de turnos com outra estratégia.</p>;
  }

  const deles = executarSequencia(alvo, turnos).eventos;
  const primeira = eventos.findIndex((e, k) => diferentes(e, deles[k]));

  return (
    <div className="comparacao">
      <div className="comparacao__topo">
        <label>
          Comparar <strong>{NOMES_ESTRATEGIA[estrategia].curto}</strong> com{' '}
          <select value={alvo} onChange={(e) => setOutra(e.target.value as Estrategia)}>
            {outras.map((e) => (
              <option key={e} value={e}>
                {NOMES_ESTRATEGIA[e].curto}
              </option>
            ))}
          </select>
        </label>
        <p className="comparacao__resumo">
          Mesma ordem de turnos: <code>{turnos.map((t) => `P${t}`).join(' ')}</code>
          <br />
          {primeira === -1
            ? 'Até aqui, as duas estratégias produziram os mesmos eventos.'
            : `Primeira diferença no passo ${primeira + 1}, no turno de P${turnos[primeira]}.`}
        </p>
      </div>
      <table className="comparacao__tabela">
        <thead>
          <tr>
            <th scope="col">Passo</th>
            <th scope="col">{NOMES_ESTRATEGIA[estrategia].curto}</th>
            <th scope="col">{NOMES_ESTRATEGIA[alvo].curto}</th>
          </tr>
        </thead>
        <tbody>
          {eventos.map((e, k) => (
            <tr key={k} className={k === primeira ? 'linha--diferenca' : diferentes(e, deles[k]) ? 'linha--diverge' : ''}>
              <th scope="row">{k + 1}</th>
              <td>
                <code>{e.instrucao}</code> {descreverEvento(e)}
              </td>
              <td>
                <code>{deles[k].instrucao}</code> {descreverEvento(deles[k])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
