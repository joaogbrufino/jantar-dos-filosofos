/** Fica fora de Mesa3D para não carregar o three.js só para essa verificação. */
export function temWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
