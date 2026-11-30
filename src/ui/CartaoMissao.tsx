import { useState } from 'react';
import type { Etapa, Missao } from '../content/missoes';

export interface EstadoApontar {
  tentativas: number;
  acertou: boolean;
  mensagem: string | null;
}

interface Props {
  missao: Missao;
  indice: number;
  /** Turnos já feitos na etapa "executar" atual. */
  feitos: number;
  apontar: EstadoApontar;
  proximoAtor: number | null;
  onContinuar: () => void;
  onReiniciarMesa: () => void;
  onExecutarRestante: () => void;
}

export default function CartaoMissao(props: Props) {
  const { missao, indice } = props;
  const etapa = missao.etapas[indice];
  const total = missao.etapas.length;

  return (
    <section className="cartao cartao-missao" aria-labelledby="titulo-etapa">
      <div className="cartao-missao__progresso">
        <span>
          Missão {missao.numero} · etapa {Math.min(indice + 1, total)} de {total}
        </span>
        <div className="barra" aria-hidden="true">
          <div className="barra__cheia" style={{ width: `${(Math.min(indice, total) / total) * 100}%` }} />
        </div>
      </div>
      {/* key: cada etapa começa sem resposta selecionada */}
      <ConteudoEtapa key={indice} etapa={etapa} {...props} />
    </section>
  );
}

function ConteudoEtapa({
  etapa,
  feitos,
  apontar,
  proximoAtor,
  onContinuar,
  onReiniciarMesa,
  onExecutarRestante,
}: Props & { etapa: Etapa }) {
  const [escolhida, setEscolhida] = useState<number | null>(null);

  switch (etapa.tipo) {
    case 'texto':
      return (
        <>
          <h2 id="titulo-etapa">{etapa.titulo}</h2>
          <p>{etapa.texto}</p>
          <button type="button" className="botao" onClick={onContinuar}>
            Continuar →
          </button>
        </>
      );

    case 'executar': {
      const terminou = feitos >= etapa.turnos.length;
      return (
        <>
          <h2 id="titulo-etapa">
            <span aria-hidden="true">▶️</span> Ação
          </h2>
          <p>{etapa.texto}</p>
          <ol className="turnos" aria-label="Ordem de turnos desta etapa">
            {etapa.turnos.map((t, k) => (
              <li key={k} className={k < feitos ? 'turnos--feito' : k === feitos ? 'turnos--proximo' : ''}>
                P{t}
              </li>
            ))}
          </ol>
          {terminou ? (
            <button type="button" className="botao" onClick={onContinuar}>
              Continuar →
            </button>
          ) : (
            <p className="dica">
              Use <strong>Avançar um passo</strong> abaixo da mesa. Próximo a agir: <strong>P{proximoAtor}</strong>.{' '}
              {etapa.turnos.length - feitos > 2 && (
                <button type="button" className="link" onClick={onExecutarRestante}>
                  Executar os {etapa.turnos.length - feitos} turnos restantes
                </button>
              )}
            </p>
          )}
        </>
      );
    }

    case 'escolha': {
      const opcao = escolhida !== null ? etapa.opcoes[escolhida] : null;
      const liberada = opcao !== null && (etapa.previsao || opcao.correta);
      return (
        <>
          <h2 id="titulo-etapa">
            <span aria-hidden="true">{etapa.previsao ? '🔮' : '❓'}</span> {etapa.previsao ? 'Previsão' : 'Pergunta'}
          </h2>
          <p>{etapa.pergunta}</p>
          <div className="opcoes" role="radiogroup" aria-label={etapa.pergunta}>
            {etapa.opcoes.map((o, k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={escolhida === k}
                className={`opcao ${escolhida === k ? (o.correta ? 'opcao--certa' : 'opcao--errada') : ''}`}
                onClick={() => setEscolhida(k)}
              >
                {o.texto}
              </button>
            ))}
          </div>
          {opcao && (
            <p className={`retorno ${opcao.correta ? 'retorno--certo' : 'retorno--errado'}`} role="status">
              {opcao.correta ? '✔ ' : etapa.previsao ? '🔎 ' : '✖ '}
              {opcao.comentario}
              {!opcao.correta && etapa.previsao && ' Guarde sua previsão e confira na mesa.'}
              {!opcao.correta && !etapa.previsao && ' Tente outra alternativa.'}
            </p>
          )}
          {liberada && (
            <button type="button" className="botao" onClick={onContinuar}>
              Continuar →
            </button>
          )}
        </>
      );
    }

    case 'apontar':
      return (
        <>
          <h2 id="titulo-etapa">
            <span aria-hidden="true">👆</span> Aponte na mesa
          </h2>
          <p>{etapa.pergunta}</p>
          <p className="dica">
            Clique na mesa 3D ou use a aba <strong>Mesa em texto</strong>.
          </p>
          {apontar.mensagem && (
            <p className={`retorno ${apontar.acertou ? 'retorno--certo' : 'retorno--errado'}`} role="status">
              {apontar.acertou ? '✔ ' : '✖ '}
              {apontar.mensagem}
            </p>
          )}
          {apontar.acertou && (
            <button type="button" className="botao" onClick={onContinuar}>
              Continuar →
            </button>
          )}
        </>
      );

    case 'reiniciar':
      return (
        <>
          <h2 id="titulo-etapa">
            <span aria-hidden="true">🔄</span> Nova rodada
          </h2>
          <p>{etapa.texto}</p>
          <button type="button" className="botao" onClick={onReiniciarMesa}>
            Reiniciar a mesa e continuar →
          </button>
        </>
      );
  }
}
