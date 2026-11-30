import { BookOpen, X } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { GLOSSARIO } from '../content/glossario';

const Contexto = createContext<(id?: string) => void>(() => {});

export function useGlossario() {
  return useContext(Contexto);
}

export function ProvedorGlossario({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState<{ id?: string } | null>(null);
  return (
    <Contexto.Provider value={(id) => setAberto({ id })}>
      {children}
      {aberto && <Gaveta foco={aberto.id} onFechar={() => setAberto(null)} />}
    </Contexto.Provider>
  );
}

/** Termo clicável dentro de um texto: abre o glossário na definição. */
export function Termo({ id, children }: { id: string; children: ReactNode }) {
  const abrir = useGlossario();
  return (
    <button type="button" className="termo" onClick={() => abrir(id)}>
      {children}
    </button>
  );
}

function Gaveta({ foco, onFechar }: { foco?: string; onFechar: () => void }) {
  const fechar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    fechar.current?.focus();
    if (foco) document.getElementById(`termo-${foco}`)?.scrollIntoView({ block: 'center' });
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [foco, onFechar]);

  return (
    <div className="gaveta-fundo" onClick={onFechar}>
      <aside
        className="gaveta"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-glossario"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="gaveta__topo">
          <h2 id="titulo-glossario" className="cartao__titulo">
            <BookOpen size={20} aria-hidden="true" /> Glossário
          </h2>
          <button ref={fechar} type="button" className="botao botao--icone" aria-label="Fechar glossário" onClick={onFechar}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <dl className="glossario">
          {GLOSSARIO.map((t) => (
            <div key={t.id} id={`termo-${t.id}`} className={`glossario__item ${t.id === foco ? 'glossario__item--foco' : ''}`}>
              <dt>{t.termo}</dt>
              <dd>{t.definicao}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
