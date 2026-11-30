import { Check, GitBranch, Lock, Repeat, ShieldCheck, X } from 'lucide-react';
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

/** Blocos somente leitura: o encaixe e o recuo mostram ordem, try/finally e os caminhos de sucesso e falha. */
export default function Blocos({ raiz, marcas }: { raiz: Bloco; marcas: Record<string, Marca> }) {
  return (
    <div className="blocos" role="tree" aria-label="Rotina em blocos">
      <NoBloco b={raiz} marcas={marcas} />
    </div>
  );
}

function Lista({ itens, marcas }: { itens: Bloco[]; marcas: Record<string, Marca> }) {
  return (
    <div className="blocos__lista" role="group">
      {itens.map((b, k) => (
        <NoBloco key={k} b={b} marcas={marcas} />
      ))}
    </div>
  );
}

function NoBloco({ b, marcas }: { b: Bloco; marcas: Record<string, Marca> }) {
  switch (b.tipo) {
    case 'laco':
      return (
        <div className="bloco bloco--envolve bloco--controle" role="treeitem">
          <div className="bloco__cabeca"><Repeat size={15} aria-hidden="true" /> {b.rotulo}</div>
          <Lista itens={b.filhos} marcas={marcas} />
          <div className="bloco__pe" />
        </div>
      );
    case 'acao': {
      const marca = b.id ? marcas[b.id] : undefined;
      return (
        <div
          className={`bloco bloco--acao bloco--${b.categoria} ${marca ? `bloco--marcado bloco--m-${marca}` : ''}`}
          role="treeitem"
          aria-current={marca ? 'step' : undefined}
        >
          <span className="bloco__texto">
            {b.rotulo}
            {b.nota && <small> · {b.nota}</small>}
          </span>
          {b.id && b.id !== 'pensar' && <code className="bloco__id">{b.id}</code>}
          <Selo marca={marca} />
        </div>
      );
    }
    case 'se': {
      const marca = marcas[b.id];
      return (
        <div className="bloco bloco--envolve bloco--tentar" role="treeitem">
          <div className={`bloco__cabeca ${marca ? `bloco--marcado bloco--m-${marca}` : ''}`} aria-current={marca ? 'step' : undefined}>
            <GitBranch size={15} aria-hidden="true" />
            <span className="bloco__texto">{b.rotulo}</span>
            <code className="bloco__id">{b.id}</code>
            <Selo marca={marca} />
          </div>
          <div className="bloco__ramo bloco__ramo--ok">
            <div className="bloco__ramo-rotulo"><Check size={14} aria-hidden="true" /> conseguiu</div>
            <Lista itens={b.sucesso} marcas={marcas} />
          </div>
          <div className="bloco__ramo bloco__ramo--falha">
            <div className="bloco__ramo-rotulo"><X size={14} aria-hidden="true" /> falhou</div>
            <Lista itens={b.falha} marcas={marcas} />
          </div>
        </div>
      );
    }
    case 'protegido':
      return (
        <div className="bloco bloco--envolve bloco--protegido" role="treeitem">
          <div className="bloco__cabeca"><ShieldCheck size={15} aria-hidden="true" /> fazer</div>
          <Lista itens={b.corpo} marcas={marcas} />
          <div className="bloco__cabeca bloco__cabeca--meio"><Lock size={15} aria-hidden="true" /> sempre, ao sair (finally)</div>
          <Lista itens={b.sempre} marcas={marcas} />
          <div className="bloco__pe" />
        </div>
      );
  }
}
