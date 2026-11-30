import type { Estrategia } from '../engine';

/** Uma linha do Java exibido. `id` liga a linha à instrução do motor (ou a "pensar"). */
export interface LinhaJava {
  texto: string;
  id?: string;
}

const L = (texto: string, id?: string): LinhaJava => ({ texto, id });

export const JAVA_RUN: Record<Estrategia, LinhaJava[]> = {
  ingenua: [
    L('public void run() {'),
    L('    while (true) {'),
    L('        pensar();', 'pensar'),
    L('        esquerdo.lock();', 'N1'),
    L('        try {'),
    L('            direito.lock();', 'N2'),
    L('            try {'),
    L('                comer();', 'N3'),
    L('            } finally {'),
    L('                direito.unlock();', 'N4'),
    L('            }'),
    L('        } finally {'),
    L('            esquerdo.unlock();', 'N5'),
    L('        }'),
    L('    }'),
    L('}'),
  ],
  parimpar: [
    L('// no construtor:'),
    L('// primeiro = (id % 2 == 0) ? esquerdo : direito;'),
    L('// segundo  = (id % 2 == 0) ? direito  : esquerdo;'),
    L(''),
    L('public void run() {'),
    L('    while (true) {'),
    L('        pensar();', 'pensar'),
    L('        primeiro.lock();', 'O1'),
    L('        try {'),
    L('            segundo.lock();', 'O2'),
    L('            try {'),
    L('                comer();', 'O3'),
    L('            } finally {'),
    L('                segundo.unlock();', 'O4'),
    L('            }'),
    L('        } finally {'),
    L('            primeiro.unlock();', 'O5'),
    L('        }'),
    L('    }'),
    L('}'),
  ],
  trylock: [
    L('public void run() {'),
    L('    while (true) {'),
    L('        pensar();', 'pensar'),
    L('        if (!esquerdo.tryLock()) continue;', 'T1'),
    L('        try {'),
    L('            if (!direito.tryLock()) continue;', 'T2'),
    L('            try {'),
    L('                comer();', 'T3'),
    L('            } finally {'),
    L('                direito.unlock();', 'T4'),
    L('            }'),
    L('        } finally {'),
    L('            esquerdo.unlock();', 'T5'),
    L('        }'),
    L('    }'),
    L('}'),
  ],
};

export const JAVA_PROGRAMA_COMPLETO = `import java.util.concurrent.locks.ReentrantLock;

class Filosofo implements Runnable {
    private final int id;
    private final ReentrantLock esquerdo, direito;

    Filosofo(int id, ReentrantLock[] garfos) {
        this.id = id;
        this.esquerdo = garfos[id];
        this.direito  = garfos[(id + 1) % garfos.length];
    }

    // public void run() { ... }  ← rotina da estratégia ativa (ao lado)

    private void pensar() { /* ... */ }
    private void comer()  { /* ... */ }
}

public class JantarDosFilosofos {
    public static void main(String[] args) {
        ReentrantLock[] garfos = new ReentrantLock[5];
        for (int i = 0; i < 5; i++) garfos[i] = new ReentrantLock();
        for (int i = 0; i < 5; i++) new Thread(new Filosofo(i, garfos), "P" + i).start();
    }
}`;

/* ---------- Blocos (somente leitura) ---------- */

export type Categoria = 'pensar' | 'pegar' | 'tentar' | 'comer' | 'devolver' | 'controle';

export type Bloco =
  | { tipo: 'laco'; rotulo: string; filhos: Bloco[] }
  | { tipo: 'acao'; id?: string; rotulo: string; param?: string; categoria: Categoria; nota?: string }
  | { tipo: 'se'; id: string; rotulo: string; param?: string; sucesso: Bloco[]; falha: Bloco[] }
  | { tipo: 'protegido'; corpo: Bloco[]; sempre: Bloco[] };

interface GarfosRotulo {
  primeiro: string;
  segundo: string;
}

export function blocosDe(estrategia: Estrategia, g: GarfosRotulo): Bloco {
  const pensar: Bloco = { tipo: 'acao', id: 'pensar', rotulo: 'pensar', categoria: 'pensar' };

  if (estrategia === 'trylock') {
    return {
      tipo: 'laco',
      rotulo: 'repetir para sempre',
      filhos: [
        pensar,
        {
          tipo: 'se',
          id: 'T1',
          rotulo: 'tentar pegar',
          param: g.primeiro,
          falha: [{ tipo: 'acao', rotulo: 'voltar ao início', nota: 'sem segurar nada', categoria: 'controle' }],
          sucesso: [
            {
              tipo: 'protegido',
              corpo: [
                {
                  tipo: 'se',
                  id: 'T2',
                  rotulo: 'tentar pegar',
                  param: g.segundo,
                  falha: [
                    {
                      tipo: 'acao',
                      rotulo: 'sair', nota: '“sempre” devolve o 1º garfo',
                      categoria: 'controle',
                    },
                  ],
                  sucesso: [
                    {
                      tipo: 'protegido',
                      corpo: [{ tipo: 'acao', id: 'T3', rotulo: 'comer', categoria: 'comer' }],
                      sempre: [{ tipo: 'acao', id: 'T4', rotulo: 'devolver', param: g.segundo, categoria: 'devolver' }],
                    },
                  ],
                },
              ],
              sempre: [{ tipo: 'acao', id: 'T5', rotulo: 'devolver', param: g.primeiro, categoria: 'devolver' }],
            },
          ],
        },
      ],
    };
  }

  const p = estrategia === 'ingenua' ? 'N' : 'O';
  return {
    tipo: 'laco',
    rotulo: 'repetir para sempre',
    filhos: [
      pensar,
      {
        tipo: 'acao',
        id: `${p}1`,
        rotulo: 'pegar', param: g.primeiro,
        nota: 'espera se ocupado',
        categoria: 'pegar',
      },
      {
        tipo: 'protegido',
        corpo: [
          {
            tipo: 'acao',
            id: `${p}2`,
            rotulo: 'pegar', param: g.segundo,
            nota: 'espera se ocupado',
            categoria: 'pegar',
          },
          {
            tipo: 'protegido',
            corpo: [{ tipo: 'acao', id: `${p}3`, rotulo: 'comer', categoria: 'comer' }],
            sempre: [{ tipo: 'acao', id: `${p}4`, rotulo: 'devolver', param: g.segundo, categoria: 'devolver' }],
          },
        ],
        sempre: [{ tipo: 'acao', id: `${p}5`, rotulo: 'devolver', param: g.primeiro, categoria: 'devolver' }],
      },
    ],
  };
}
