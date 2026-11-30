import type { Resultado } from '../engine';

/** Cor de cada filósofo: usada na mesa 3D, nos chips e no garfo em posse. Sempre acompanhada de rótulo. */
export const COR_FILOSOFO = ['#e4572e', '#1f9e89', '#d9a21b', '#7a4fb5', '#2f7fd6'];
export const COR_GARFO_LIVRE = '#c9ced6';

/** Cor do pulso de cada ação na mesa. */
export const COR_RESULTADO: Record<Resultado, string> = {
  obteve: '#4cc38a',
  comeu: '#4cc38a',
  devolveu: '#6aa3ff',
  aguarda: '#f2b84b',
  continua_aguardando: '#f2b84b',
  falhou: '#ff6b6b',
};
