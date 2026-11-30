import { NOMES_ESTRATEGIA } from '../engine';
import { MISSOES } from '../content/missoes';
import type { Progresso } from '../state/armazenamento';

interface Props {
  progresso: Progresso;
  onAbrirMissao: (id: string) => void;
  onExplorar: () => void;
}

const PASSOS = [
  { icone: '🎯', titulo: 'Missão curta', texto: 'Um objetivo em uma frase.' },
  { icone: '🔮', titulo: 'Previsão', texto: 'Antes de agir, diga o que vai acontecer.' },
  { icone: '⏭', titulo: 'Ação', texto: 'Avance um passo de cada vez.' },
  { icone: '👀', titulo: 'Consequência visível', texto: 'Mesa, código e histórico mudam juntos.' },
];

export default function Trilha({ progresso, onAbrirMissao, onExplorar }: Props) {
  return (
    <div className="trilha">
      <section className="trilha__heroi">
        <div>
          <p className="sobretitulo">Concorrência para iniciantes</p>
          <h1>Cinco filósofos, cinco garfos e uma pergunta</h1>
          <p className="trilha__pergunta">
            “Quem está agindo, qual instrução executou e por que o garfo mudou ou permaneceu onde estava?”
          </p>
          <p>
            Cada filósofo é uma <strong>thread</strong> e cada garfo é um <strong>lock</strong>. Siga as missões para provocar um
            impasse, quebrá-lo e entender a diferença entre esperar e desistir.
          </p>
        </div>
        <ol className="metodo" aria-label="Como funcionam as missões">
          {PASSOS.map((p) => (
            <li key={p.titulo}>
              <span className="metodo__icone" aria-hidden="true">
                {p.icone}
              </span>
              <strong>{p.titulo}</strong>
              <span>{p.texto}</span>
            </li>
          ))}
        </ol>
      </section>

      <h2 className="trilha__titulo">Trilha de missões</h2>
      <ol className="trilha__missoes">
        {MISSOES.map((m) => {
          const concluida = progresso.concluidas.includes(m.id);
          const etapa = Math.min(progresso.etapas[m.id] ?? 0, m.etapas.length);
          const andamento = concluida ? 1 : etapa / m.etapas.length;
          const acao = concluida ? 'Rever' : etapa > 0 ? 'Continuar' : 'Começar';
          return (
            <li key={m.id} className={`cartao missao ${concluida ? 'missao--concluida' : ''}`}>
              <div className="missao__numero" aria-hidden="true">
                {concluida ? '✔' : m.numero}
              </div>
              <div className="missao__corpo">
                <p className="sobretitulo">
                  Missão {m.numero} · {NOMES_ESTRATEGIA[m.estrategia].curto}
                </p>
                <h3>{m.titulo}</h3>
                <p>{m.objetivo}</p>
                <div className="barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(andamento * 100)} aria-label={`Progresso da missão ${m.numero}`}>
                  <div className="barra__cheia" style={{ width: `${andamento * 100}%` }} />
                </div>
                <p className="missao__estado">{concluida ? 'Concluída' : etapa > 0 ? `Etapa ${etapa + 1} de ${m.etapas.length}` : 'Não iniciada'}</p>
              </div>
              <button type="button" className={concluida ? 'botao botao--secundario' : 'botao'} onClick={() => onAbrirMissao(m.id)}>
                {acao} <span className="visualmente-oculto">a missão {m.numero}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <section className="cartao explorar">
        <div>
          <h2>Explorar a mesa</h2>
          <p>Quer testar um cenário específico? No laboratório as três estratégias ficam disponíveis desde o início.</p>
        </div>
        <button type="button" className="botao botao--secundario" onClick={onExplorar}>
          Abrir o laboratório →
        </button>
      </section>
    </div>
  );
}
