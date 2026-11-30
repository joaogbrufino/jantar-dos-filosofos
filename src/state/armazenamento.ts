/** Leitura e escrita protegidas: em modo privado ou com armazenamento bloqueado, a página segue funcionando. */
export function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

export function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem persistência: tudo bem */
  }
}

export interface Progresso {
  concluidas: string[];
  /** Etapa em que o aluno parou em cada missão. */
  etapas: Record<string, number>;
}

export const CHAVE_PROGRESSO = 'jdf.progresso.v1';
export const CHAVE_INTRO = 'jdf.introVista.v1';
