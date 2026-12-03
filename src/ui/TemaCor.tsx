import { Monitor, Moon, Sun } from 'lucide-react';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { gravar, ler } from '../state/armazenamento';

/** Preferência de cor: claro, escuro ou seguir o sistema operacional. */
export type Preferencia = 'claro' | 'escuro' | 'sistema';

/** A mesma chave é lida pelo script do index.html, antes da primeira pintura. */
export const CHAVE_TEMA_COR = 'jdf.temaCor.v1';
const COR_BARRA = { claro: '#2e1418', escuro: '#2a1a14' };

interface ContextoTema {
  preferencia: Preferencia;
  escuro: boolean;
  definir: (p: Preferencia) => void;
}

const Contexto = createContext<ContextoTema>({ preferencia: 'sistema', escuro: false, definir: () => {} });

export function useTemaCor() {
  return useContext(Contexto);
}

function sistemaEscuro() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

export function ProvedorTemaCor({ children }: { children: ReactNode }) {
  const [preferencia, setPreferencia] = useState<Preferencia>(() => ler<Preferencia>(CHAVE_TEMA_COR, 'sistema'));
  const [sistema, setSistema] = useState(sistemaEscuro);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const ouvir = () => setSistema(mq.matches);
    mq.addEventListener('change', ouvir);
    return () => mq.removeEventListener('change', ouvir);
  }, []);

  // a plataforma usa somente o tema claro
  const escuro = false;
  void preferencia;
  void sistema;

  useEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.tema = escuro ? 'escuro' : 'claro';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? COR_BARRA.escuro : COR_BARRA.claro);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', escuro ? 'dark' : 'light');
  }, [escuro]);

  const definir = (p: Preferencia) => {
    setPreferencia(p);
    gravar(CHAVE_TEMA_COR, p);
  };

  return <Contexto.Provider value={{ preferencia, escuro, definir }}>{children}</Contexto.Provider>;
}

const OPCOES: { valor: Preferencia; rotulo: string; Icone: typeof Sun }[] = [
  { valor: 'claro', rotulo: 'Tema claro', Icone: Sun },
  { valor: 'escuro', rotulo: 'Tema escuro', Icone: Moon },
  { valor: 'sistema', rotulo: 'Seguir o sistema', Icone: Monitor },
];

/** Alternador compacto (ícone + rótulo acessível + dica), no cabeçalho. */
export function AlternadorTema() {
  const { preferencia, definir } = useTemaCor();
  return (
    <div className="tema-cor" role="radiogroup" aria-label="Tema de cores">
      {OPCOES.map(({ valor, rotulo, Icone }) => (
        <button
          key={valor}
          type="button"
          role="radio"
          aria-checked={preferencia === valor}
          aria-label={rotulo}
          title={rotulo}
          onClick={() => definir(valor)}
        >
          <Icone size={16} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
