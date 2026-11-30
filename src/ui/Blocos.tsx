import { ChevronDown, Flag, GitBranch, Lock, Repeat, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Bloco } from '../content/codigo';

export type Marca = 'proxima' | 'executou' | 'aguardando' | 'falhou' | 'estado';

const ROTULO_MARCA: Record<Marca, string> = {
  proxima: 'próxima',
  executou: 'executou',
  aguardando: 'aguardando aqui',
  falhou: 'falhou aqui',
  estado: 'agora',
};

export function Selo({ marca }: { marca?: Marca }) {
  if (!marca) return null;
  return <span className={`selo selo--${marca}`}>{ROTULO_MARCA[marca]}</span>;
}

/**
 * Blocos no estilo de encaixe (somente leitura): cada peça tem recorte em cima e
 * saliência embaixo, e as peças em "C" envolvem o que executam dentro. A forma
 * mostra a ordem e o aninhamento do try/finally sem precisar ler o Java.
 */
export default function Blocos({ raiz, marcas, filosofo }: { raiz: Bloco; marcas: Record<string, Marca>; filosofo: number }) {
  return (
    <div className="area-blocos">
      <div className="area-blocos__pilha" role="tree" aria-label="Rotina em blocos">
        <div className="peca peca--chapeu" role="treeitem">
          <div className="peca__corpo">
            <Flag size={15} aria-hidden="true" />
            <span>
              quando <strong>P{filosofo}</strong> iniciar
            </span>
            <code className="peca__id">run()</code>
          </div>
        </div>
        <NoBloco b={raiz} marcas={marcas} />
      </div>
    </div>
  );
}

function Pilha({ itens, marcas }: { itens: Bloco[]; marcas: Record<string, Marca> }) {
  return (
    <div className="pilha" role="group">
      {itens.map((b, k) => (
        <NoBloco key={k} b={b} marcas={marcas} />
      ))}
    </div>
  );
}

function Param({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <span className="peca__param">
      {texto} <ChevronDown size={12} aria-hidden="true" />
    </span>
  );
}

function classeMarca(marca?: Marca) {
  return marca ? ` peca--marcada peca--m-${marca}` : '';
}

/** Peça em "C": barra de cima, braço lateral com bocas e barra de baixo. */
function PecaC({
  cor,
  marca,
  topo,
  bocas,
}: {
  cor: string;
  marca?: Marca;
  topo: ReactNode;
  bocas: { rotulo?: ReactNode; conteudo: ReactNode }[];
}) {
  return (
    <div className={`peca-c peca-c--${cor}`} role="treeitem" aria-current={marca ? 'step' : undefined}>
      <div className={`peca-c__barra peca-c__barra--topo${classeMarca(marca)}`}>
        <div className="peca__corpo">{topo}</div>
      </div>
      {bocas.map((b, k) => (
        <div key={k}>
          {b.rotulo && (
            <div className="peca-c__barra peca-c__barra--meio">
              <div className="peca__corpo">{b.rotulo}</div>
            </div>
          )}
          <div className="peca-c__boca">{b.conteudo}</div>
        </div>
      ))}
      <div className="peca-c__barra peca-c__barra--base">
        <div className="peca__corpo" />
      </div>
    </div>
  );
}

function NoBloco({ b, marcas }: { b: Bloco; marcas: Record<string, Marca> }) {
  switch (b.tipo) {
    case 'laco':
      return (
        <PecaC
          cor="laco"
          topo={
            <>
              <Repeat size={15} aria-hidden="true" /> {b.rotulo}
            </>
          }
          bocas={[{ conteudo: <Pilha itens={b.filhos} marcas={marcas} /> }]}
        />
      );
    case 'acao': {
      const marca = b.id ? marcas[b.id] : undefined;
      return (
        <div className={`peca peca--${b.categoria}${classeMarca(marca)}`} role="treeitem" aria-current={marca ? 'step' : undefined}>
          <div className="peca__corpo">
            <span>{b.rotulo}</span>
            <Param texto={b.param} />
            {b.nota && <small className="peca__nota">{b.nota}</small>}
            {b.id && b.id !== 'pensar' && <code className="peca__id">{b.id}</code>}
            <Selo marca={marca} />
          </div>
        </div>
      );
    }
    case 'se': {
      const marca = marcas[b.id];
      return (
        <PecaC
          cor="tentar"
          marca={marca}
          topo={
            <>
              <GitBranch size={15} aria-hidden="true" /> se
              <span className="peca__condicao">
                {b.rotulo} <Param texto={b.param} />
              </span>
              então
              <code className="peca__id">{b.id}</code>
              <Selo marca={marca} />
            </>
          }
          bocas={[
            { conteudo: <Pilha itens={b.sucesso} marcas={marcas} /> },
            { rotulo: <>senão (falhou)</>, conteudo: <Pilha itens={b.falha} marcas={marcas} /> },
          ]}
        />
      );
    }
    case 'protegido':
      return (
        <PecaC
          cor="protegido"
          topo={
            <>
              <ShieldCheck size={15} aria-hidden="true" /> fazer
            </>
          }
          bocas={[
            { conteudo: <Pilha itens={b.corpo} marcas={marcas} /> },
            {
              rotulo: (
                <>
                  <Lock size={14} aria-hidden="true" /> sempre, ao sair (finally)
                </>
              ),
              conteudo: <Pilha itens={b.sempre} marcas={marcas} />,
            },
          ]}
        />
      );
  }
}
