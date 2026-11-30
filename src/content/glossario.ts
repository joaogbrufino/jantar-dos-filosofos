export interface Termo {
  id: string;
  termo: string;
  definicao: string;
}

export const GLOSSARIO: Termo[] = [
  {
    id: 'thread',
    termo: 'Thread',
    definicao:
      'Uma linha de execução dentro de um programa. Aqui, cada filósofo é uma thread: todas rodam o mesmo código e compartilham os mesmos cinco garfos.',
  },
  {
    id: 'recurso',
    termo: 'Recurso compartilhado',
    definicao: 'Algo que mais de uma thread usa. Cada garfo é compartilhado por dois vizinhos.',
  },
  {
    id: 'exclusao',
    termo: 'Exclusão mútua',
    definicao: 'Garantia de que só uma thread por vez usa o recurso. Um garfo tem no máximo um dono.',
  },
  {
    id: 'lock',
    termo: 'Lock / ReentrantLock',
    definicao:
      'Objeto Java que implementa exclusão mútua. Cada garfo é um ReentrantLock. Só quem obteve o lock pode chamar unlock().',
  },
  {
    id: 'bloqueante',
    termo: 'Aquisição bloqueante — lock()',
    definicao:
      'Se o lock estiver ocupado, a thread fica parada naquela linha até ele ser liberado. Ela não executa mais nada enquanto espera.',
  },
  {
    id: 'trylock',
    termo: 'Tentativa — tryLock()',
    definicao:
      'Tenta obter o lock e responde na hora: true se conseguiu, false se estava ocupado. A thread nunca fica parada; o programa decide o que fazer com a falha.',
  },
  {
    id: 'secao',
    termo: 'Seção crítica',
    definicao: 'Trecho de código que usa o recurso compartilhado e não pode ser executado por duas threads ao mesmo tempo. Aqui: comer().',
  },
  {
    id: 'coffman',
    termo: 'Condições de Coffman',
    definicao:
      'Quatro condições que, juntas, permitem um deadlock: exclusão mútua, posse e espera, não preempção e espera circular. Quebrar qualquer uma impede o deadlock.',
  },
  {
    id: 'deadlock',
    termo: 'Deadlock (impasse)',
    definicao: 'Espera circular que impede qualquer avanço: cada thread espera um recurso que outra do ciclo segura.',
  },
  {
    id: 'livelock',
    termo: 'Livelock',
    definicao:
      'As threads continuam agindo (pegam, falham, devolvem), mas sem progresso útil. Diferente do deadlock, ninguém está parado.',
  },
  {
    id: 'starvation',
    termo: 'Starvation (inanição)',
    definicao:
      'Um participante fica indefinidamente sem progredir enquanto outros avançam. Um intervalo curto sem refeição, sozinho, não demonstra inanição.',
  },
  {
    id: 'simulacao',
    termo: 'Simulação passo a passo',
    definicao:
      'Nada aqui é executado numa JVM. Um motor determinístico simula o código Java, um evento por passo. A ordem dos turnos é escolhida pela missão ou pelo escalonador didático — a JVM real não garante ordem nem justiça.',
  },
];
