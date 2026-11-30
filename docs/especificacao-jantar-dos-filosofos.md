# Especificação — O Jantar dos Filósofos (versão revisada)

> Esta revisão parte da especificação original e fixa as decisões que ela deixava em aberto. As mudanças estão resumidas na seção 0. Quando houver conflito, vale este documento.

> **Atualização (30/11/2026):** por decisão do grupo, a trilha de missões com perguntas (seção 3) foi substituída por **simulações prontas** reproduzíveis em sala, com narração por passo. A mesa 3D passou a animar cada ação do motor, e a interface adotou a biblioteca de ícones Lucide e raios de borda padronizados. O README descreve o estado atual.

## 0. O que mudou em relação à versão anterior

| # | Mudança | Motivo |
|---|---|---|
| 1 | **Sem JVM.** O Java é só código exibido ao aluno, e a simulação roda inteira no navegador (seção 2). | A disciplina não exige execução real. |
| 2 | **Modelo de instruções explícito.** Cada estratégia virou uma lista numerada de instruções. A seção 4.3 define quais instruções gastam um turno. | A versão anterior não dizia quantos turnos durava uma refeição nem se `pensar()` contava como passo. |
| 3 | **Geometria fixa.** A numeração segue o sentido anti-horário visto de cima, e a mesa mostra marcadores E/D (seção 4.1). | Pela câmera elevada, a esquerda e a direita do filósofo aparecem espelhadas para quem olha. |
| 4 | **Escalonador da exploração.** A exploração tem dois modos: circular e aleatório com semente. Filósofos bloqueados não são escalonados automaticamente (seção 4.4). | Na ordem circular pura, a estratégia ingênua sempre trava e o TryLock sempre entra em livelock, então o aluno nunca veria a ingênua funcionar. |
| 5 | **Ligação com as condições de Coffman** em cada estratégia e no fechamento das missões (seção 4.5). | O conteúdo foi visto em aula, no slide das condições de Coffman. |
| 6 | **Respostas por clique na cena**, além de escolha comentada (seção 3.2). | Aproxima a experiência das atividades do Minecraft e treina a leitura da mesa. |
| 7 | **Histórico com fatos fixos.** As dicas que dependem do estado atual aparecem só em "Última ação" (seção 5.6). | Uma frase como "agora P4 pode pegá-lo" fica falsa assim que alguém pega o garfo. |
| 8 | **Contador neutro** de tentativas sem refeição (seção 4.6). | Deixa o livelock visível sem a plataforma afirmar um diagnóstico. |
| 9 | **Extensões opcionais:** missão bônus sobre livelock, estratégia "Garçom" com `Semaphore` e modo apresentação (seção 8). | Ficam fora do escopo mínimo e entram se houver tempo. |
| 10 | **Stack:** react-three-fiber em vez de Three.js puro; blocos feitos com componentes próprios; testes com Vitest e Playwright (seção 7). | É menos código de integração, e os blocos são apenas para leitura. |

---

## 1. Objetivo e critérios

Construir uma plataforma web educacional em **português do Brasil** para quem está começando a estudar concorrência. O problema central é o Jantar dos Filósofos. A banca avalia três critérios: **didática, interface e usabilidade**.

A referência pedagógica são as atividades de programação do Minecraft Education: **missão curta → previsão → ação → consequência visível**. A inspiração é a pedagogia, não a estética. A identidade visual deve ser própria, sem texturas de blocos, fontes ou personagens que lembrem o jogo. A mesa é o foco visual.

Pergunta que orienta todas as telas:

> **"Quem está agindo, qual instrução executou e por que o garfo mudou ou permaneceu onde estava?"**

## 2. Escopo da primeira versão

**Entra na v1:**
- Uma trilha guiada com 3 missões (seção 3).
- Um laboratório explorável, com:
  - mesa 3D;
  - painel de código com as abas **Blocos** e **Java**;
  - seleção exclusiva entre as estratégias **Ingênua**, **Par/ímpar** e **TryLock**;
  - controles de execução;
  - comparação entre estratégias;
  - histórico;
  - glossário.
- O progresso das missões fica salvo no dispositivo.

**Sobre o Java:**
- Todo exemplo de concorrência mostrado ao aluno está em Java, usando `ReentrantLock`.
- Nenhum código é compilado ou executado. Um **motor determinístico em TypeScript** simula a execução passo a passo.
- A interface identifica a experiência como **"Simulação passo a passo de um exemplo em Java"** e explica, no glossário, que a ordem dos turnos é didática e não representa o escalonador da JVM.
- O código exibido precisa ser **Java válido**. Durante o desenvolvimento, compile os trechos uma vez fora da plataforma para conferir (seção 6).

**Fica para depois:** contas de usuário, ranking, editor de blocos, compilador online e avatares personalizáveis.

## 3. Jornada do aluno

### 3.1 Entrada

A tela inicial é a **trilha de missões**. Cada cartão mostra:
- o objetivo da missão em uma frase;
- o progresso;
- a ação **Começar**, **Continuar** ou **Rever**.

Um botão secundário, **Explorar a mesa**, abre o laboratório.

No primeiro acesso à mesa, uma introdução curta, que pode ser dispensada e consultada de novo, explica a regra: *há cinco filósofos e cinco garfos, um entre cada par de vizinhos. Cada filósofo precisa dos dois garfos ao seu lado para comer e devolve os dois depois.*

### 3.2 Formatos de pergunta

- **Apontar na cena:** "Clique no garfo que P0 está esperando", "Clique em quem segura G1". A mesma pergunta pode ser respondida pelo equivalente textual da mesa (seção 5.7).
- **Escolha comentada:** alternativas curtas. Cada uma, quando escolhida, mostra um comentário que explica por que está certa ou errada.
- **Previsão:** é feita *antes* de revelar o próximo passo. Ela não reprova o aluno: se a previsão estiver errada, a plataforma mostra o que aconteceu e pergunta de novo.

**Resposta incorreta:** a dica aponta algo observável na mesa (por exemplo, "Veja quem ainda segura G1") e o aluno pode tentar de novo. Depois de duas tentativas erradas, a plataforma destaca o elemento relevante na cena.

### 3.3 Missões

Os turnos de cada missão são fixos, definidos pelo roteiro. Os resultados esperados estão na seção 4.7.

| Missão | Turnos do roteiro | Fluxo | Evidência para concluir |
|---|---|---|---|
| **1. Descubra o impasse** · Ingênua | Parte A: `P0, P0, P1`<br>Parte B: `P0 P1 P2 P3 P4 P0 P1 P2 P3 P4` | **A (aquecimento):** guie P0 até ele pegar G0 e G1, depois dê a vez a P1, que fica aguardando G1. Pergunta: "Por que P1 está parado?" Em seguida a mesa é reiniciada.<br>**B (desafio):** antes de executar, pergunte o que acontecerá se cada filósofo pegar o garfo esquerdo antes de alguém tentar o direito. Execute até aparecer o **Impasse**. | O aluno clica no garfo que P0 espera (G1) e em quem o segura (P1). A explicação final percorre a cadeia P0→P1→P2→P3→P4→P0 e mostra que **as 4 condições de Coffman** estão presentes. |
| **2. Quebre o círculo** · Par/ímpar | Os mesmos 10 turnos da parte B, mais `P0` | Pergunte qual é o primeiro filósofo que escolhe um garfo diferente do que escolheria na estratégia ingênua. Execute até a primeira refeição terminar, no passo 11. | O aluno aponta P1, no passo 2, que pega G2 em vez de G1. Depois explica, por escolha comentada, que inverter a ordem nos ímpares **quebra a espera circular**. |
| **3. Solte e tente novamente** · TryLock | `P0, P1, P0` (pausa) `P0` e, opcionalmente, `P1` | P0 pega G0 e P1 pega G1. P0 tenta G1 e **falha**. A plataforma pausa e pede uma previsão: "O que P0 faz no próximo passo?" Em seguida revela a devolução. | O aluno prevê que P0 vai devolver G0 e depois aponta G0 como o garfo que ficou livre. Por escolha comentada, explica por que uma nova tentativa ainda pode falhar: P1 continua com G1. No fechamento, a plataforma mostra que o TryLock **quebra a posse e espera**. |

**Regras gerais:**
- Para concluir uma missão, o aluno precisa observar o episódio e responder às perguntas.
- As missões podem ser revisitadas.
- Na exploração livre, as três estratégias ficam disponíveis desde o início.
- **Trocar de estratégia durante uma missão:**
  1. Um aviso explica que a missão será pausada e que a mesa vai reiniciar na nova estratégia.
  2. Ao confirmar, a plataforma abre a exploração.
  3. O botão **Retomar missão** volta ao ponto em que o aluno estava.

## 4. Contrato da simulação

### 4.1 Mesa e geometria

- Os identificadores são estáveis: **P0 a P4** para os filósofos e **G0 a G4** para os garfos.
- Para o filósofo Pi, o garfo **esquerdo é Gi** e o **direito é G((i+1) mod 5)**. Assim, G0 fica entre P4 e P0.
- **Numeração em sentido anti-horário vista de cima.** Com cada filósofo virado para o centro da mesa, isso coloca Gi à esquerda e G(i+1) à direita dele.
- Pela câmera elevada, a esquerda e a direita podem parecer espelhadas. Para evitar confusão:
  - ao inspecionar um filósofo, a cena mostra os marcadores **E** e **D** sobre os dois garfos dele;
  - os textos usam "1º garfo" e "2º garfo" sempre que a ordem importar mais que o lado.

### 4.2 Invariantes, verificados a cada passo

1. Cada garfo está livre ou tem **exatamente um** dono.
2. Só o dono pode devolver um garfo.
3. Um filósofo só come quando segura os dois garfos adjacentes.
4. A refeição é contada **uma única vez**, no evento `comer`.
5. A posse muda **somente** em um evento de aquisição ou de devolução, independentemente da duração da animação.

### 4.3 Modelo de instruções

Cada filósofo é uma **thread lógica** com seu próprio contador de instruções (`pc`). **Um turno executa a instrução apontada pelo `pc` e gera exatamente um evento.**

- **`pensar()` não gasta turno.** É o estado visual de um filósofo cujo `pc` está no início do laço. O primeiro turno dele já é a tentativa de pegar o 1º garfo, e o evento pode dizer "ficou com fome e tentou pegar G0".
- **`comer()` gasta 1 turno**, e a refeição é contada nesse evento.
- Cada `unlock()` gasta 1 turno.
- **Aquisição bloqueante (`lock()`):**
  - se o garfo está livre, o filósofo o pega e o `pc` avança;
  - se está ocupado, o evento é "aguarda Gj (com Pk)" e o `pc` **não** avança;
  - nos turnos seguintes do mesmo filósofo, o motor tenta de novo: ou ele pega o garfo, ou o evento é "continua aguardando".
- **Tentativa não bloqueante (`tryLock()`):** a falha é um evento próprio. O `pc` vai para a próxima instrução executável, nunca fica parado.

#### Ingênua (todos: esquerdo e depois direito)

```java
public void run() {
    while (true) {
        pensar();
        esquerdo.lock();                 // N1
        try {
            direito.lock();              // N2
            try {
                comer();                 // N3
            } finally {
                direito.unlock();        // N4
            }
        } finally {
            esquerdo.unlock();           // N5  → volta a pensar
        }
    }
}
```

#### Par/ímpar (pares: esquerdo e depois direito; ímpares: direito e depois esquerdo)

```java
// no construtor:
this.primeiro = (id % 2 == 0) ? esquerdo : direito;
this.segundo  = (id % 2 == 0) ? direito  : esquerdo;

public void run() {
    while (true) {
        pensar();
        primeiro.lock();                 // O1
        try {
            segundo.lock();              // O2
            try {
                comer();                 // O3
            } finally {
                segundo.unlock();        // O4
            }
        } finally {
            primeiro.unlock();           // O5  → volta a pensar
        }
    }
}
```

#### TryLock (todos: esquerdo e depois direito, sem bloquear)

```java
public void run() {
    while (true) {
        pensar();
        if (!esquerdo.tryLock()) continue;     // T1  falha → volta a pensar, sem segurar nada
        try {
            if (!direito.tryLock()) continue;  // T2  falha → o finally devolve o esquerdo (T5)
            try {
                comer();                       // T3
            } finally {
                direito.unlock();              // T4
            }
        } finally {
            esquerdo.unlock();                 // T5  → volta a pensar
        }
    }
}
```

O `continue` dentro do `try` executa o `finally` antes de voltar ao laço. Por isso a falha em T2 e a devolução em T5 são **dois turnos separados**, e o `unlock()` só é chamado para o garfo que foi obtido.

**Classe comum**, exibida em "Ver programa completo", recolhível na aba Java:

```java
import java.util.concurrent.locks.ReentrantLock;

class Filosofo implements Runnable {
    private final int id;
    private final ReentrantLock esquerdo, direito;

    Filosofo(int id, ReentrantLock[] garfos) {
        this.id = id;
        this.esquerdo = garfos[id];
        this.direito  = garfos[(id + 1) % garfos.length];
    }
    // run() da estratégia ativa
    private void pensar() { /* ... */ }
    private void comer()  { /* ... */ }
}

public class JantarDosFilosofos {
    public static void main(String[] args) {
        ReentrantLock[] garfos = new ReentrantLock[5];
        for (int i = 0; i < 5; i++) garfos[i] = new ReentrantLock();
        for (int i = 0; i < 5; i++) new Thread(new Filosofo(i, garfos), "P" + i).start();
    }
}
```

#### Estados exibidos (derivados do `pc` e da posse)

| Estado | Condição | Ícone e cor (sempre com rótulo) |
|---|---|---|
| Pensando | `pc` no início do laço e sem garfos | 💭 neutro |
| Tentando | `pc` em uma aquisição e o último evento não foi de espera | ✋ |
| Aguardando Gj | bloqueado em `lock()` de um garfo ocupado | ⏳ âmbar |
| Tentativa falhou | o último evento foi uma falha de `tryLock()`; mostra a próxima instrução | ↩️ |
| Comendo | segura os dois garfos e o `pc` está em `comer()` | 🍝 verde |
| Devolvendo | `pc` em um `unlock()` | 📤 |

### 4.4 Escalonamento

- **Na trilha:** o roteiro de cada missão define quem age em cada turno.
- **Na exploração:**
  - **Dar a vez a Pi:** é sempre permitido. Se Pi estiver bloqueado, o evento registra "continua aguardando".
  - **Ordem circular automática:** P0→P4, pulando quem está bloqueado em um garfo ainda ocupado.
  - **Aleatório com semente:** sorteia entre os filósofos executáveis usando um gerador pseudoaleatório com semente, por exemplo mulberry32. A semente aparece na tela e tem os botões "copiar" e "nova semente". Mesma semente, mesma estratégia e mesmo estado inicial produzem sempre o mesmo histórico.
- **Executável** é o filósofo que não está bloqueado num `lock()` de garfo ocupado. Uma falha de `tryLock()` mantém o filósofo executável.
- **Inspecionar não é agir.** Clicar em um filósofo só muda o foco. A interface mostra separadamente **"Inspecionando: P2"** e **"Último a agir: P3"**.
- **Documentação obrigatória:** o README e o glossário explicam que o escalonador é didático e que a JVM não garante ordem nem justiça. `ReentrantLock()` padrão não é justo.

### 4.5 Estratégias e condições de Coffman

| Estratégia | Comportamento | Interpretação correta | Condição de Coffman |
|---|---|---|---|
| **Ingênua** | Bloqueia no esquerdo e depois no direito, segurando o primeiro enquanto espera. | **Pode** produzir deadlock. Outras ordens de turnos permitem refeições. | As 4 estão presentes: exclusão mútua, posse e espera, não preempção e espera circular. |
| **Par/ímpar** | P0, P2 e P4: esquerdo e depois direito. P1 e P3: direito e depois esquerdo. As duas aquisições são bloqueantes. | Nesta mesa, a ordem assimétrica impede o ciclo completo de espera. **Uma espera individual continua possível.** | Quebra a **espera circular**. |
| **TryLock** | Falha no 1º garfo: volta sem liberar nada. Falha no 2º: devolve o 1º e depois volta. | A falha devolve o controle ao programa. Repetições sincronizadas podem gerar atividade sem refeição. **Não promete** tempo máximo de espera nem justiça. | Quebra a **posse e espera**, porque o filósofo nunca espera bloqueado segurando um garfo. |

### 4.6 Diagnóstico

- **Grafo de espera.** Para cada filósofo bloqueado em `lock()`, registre a aresta "Pi aguarda Gj, que está com Pk".
- **Impasse.** Exiba **Impasse** quando houver um ciclo nesse grafo. Ao detectá-lo, o motor pausa a execução e a interface:
  - mostra a cadeia (P0→P1→…→P0);
  - deixa o aluno percorrer o ciclo na mesa com "próximo da cadeia".
- **Rede de segurança.** Se nenhum filósofo for executável e não houver ciclo, é um erro do motor e deve falhar nos testes.
- **Falha de `tryLock()` nunca é impasse**, porque sempre existe uma próxima instrução executável.
- **Contador neutro,** visível na exploração: "Passos desde a última refeição: N · Tentativas falhas: M". A plataforma **não** rotula livelock nem starvation automaticamente.
- **Glossário:**
  - **Deadlock:** espera circular que impede qualquer avanço.
  - **Livelock:** os filósofos continuam agindo, mas sem progresso útil.
  - **Starvation:** um participante fica indefinidamente sem progredir. Um intervalo curto sem refeição, sozinho, não demonstra inanição.

### 4.7 Sequências de referência

Todas começam com os cinco garfos livres e servem como **testes automatizados** e roteiro de demonstração. Os resultados abaixo foram conferidos com um protótipo do modelo de instruções da seção 4.3.

**A. Ingênua com impasse:** `P0 P1 P2 P3 P4 P0 P1 P2 P3 P4`

| Passo | Evento |
|---|---|
| 1–5 | Cada Pi pega Gi (N1). |
| 6 | P0 aguarda G1 (com P1). |
| 7 | P1 aguarda G2 (com P2). |
| 8 | P2 aguarda G3 (com P3). |
| 9 | P3 aguarda G4 (com P4). |
| 10 | P4 aguarda G0 (com P0) → **Impasse** P0→P1→P2→P3→P4→P0 |

**B. Par/ímpar com os mesmos turnos e mais P0:** `P0 P1 P2 P3 P4 P0 P1 P2 P3 P4 P0`

| Passo | Evento |
|---|---|
| 1 | P0 pega G0. |
| 2 | P1 pega **G2**. ← primeira diferença em relação à Ingênua |
| 3 | P2 aguarda G2 (com P1). |
| 4 | P3 pega G4. |
| 5 | P4 aguarda G4 (com P3). |
| 6 | P0 pega G1 → passa a comer. |
| 7 | P1 aguarda G1 (com P0). |
| 8 | P2 continua aguardando G2. |
| 9 | P3 pega G3. |
| 10 | P4 continua aguardando G4. |
| 11 | P0 come (refeição 1). |

Não há ciclo em nenhum passo.

**C. TryLock com devolução:** `P0 P1 P0 P0 P1`

| Passo | Evento |
|---|---|
| 1 | P0 pega G0 (T1). |
| 2 | P1 pega G1 (T1). |
| 3 | P0 tenta G1 e **falha** (T2). **Pausa:** G0 continua com P0. |
| 4 | P0 devolve G0 (T5). |
| 5 | P1 pega G2 (T2). |

**D. Ingênua sem impasse:** `P0 P0 P0 P0 P0`

| Passo | Evento |
|---|---|
| 1 | P0 pega G0. |
| 2 | P0 pega G1. |
| 3 | P0 come (refeição 1). |
| 4 | P0 devolve G1. |
| 5 | P0 devolve G0. |

**E. Aquecimento da Missão 1:** `P0 P0 P1`

| Passo | Evento |
|---|---|
| 1 | P0 pega G0. |
| 2 | P0 pega G1. |
| 3 | P1 aguarda G1 (com P0). |

**F. TryLock em ordem circular (livelock):** P0 a P4 repetidos

- Passos 1 a 5: cada filósofo pega o garfo esquerdo.
- Passos 6 a 10: cada um falha ao tentar o garfo direito.
- Passos 11 a 15: cada um devolve o garfo esquerdo.
- O estado volta ao inicial e o ciclo se repete a cada **15 passos**, sem nenhuma refeição.

## 5. Interface e interação

### 5.1 Estrutura da tela

- **Barra superior:** missão atual, objetivo e acesso à trilha.
- **Seletor de estratégia:** três botões de seleção exclusiva (`role="radiogroup"`). Mostra o nome completo da estratégia ativa e um selo "Simulação passo a passo de um exemplo em Java". Fica visualmente separado dos controles de execução.
- **Desktop:** mesa à esquerda, painel de código à direita e feedback abaixo da mesa.
- **Telas estreitas:** a mesa vem primeiro, depois o painel de código e o feedback. O objetivo, a última ação e os controles ficam fixos e acessíveis sem precisar girar a câmera.

### 5.2 Mesa 3D

- Cinco lugares e cinco garfos identificáveis, com rótulos P0–P4 e G0–G4 sempre visíveis.
- Geometria simples (cilindros e cápsulas), priorizando legibilidade e desempenho.
- A câmera começa elevada e estável. A câmera padrão basta para todas as missões. Girar e dar zoom são opcionais, e um botão "recentralizar" volta à posição inicial.
- Um garfo livre fica sobre a mesa. Um garfo em uso fica na mão do dono e ganha a cor dele, mas mantém o rótulo.
- Ao inspecionar um filósofo:
  - seus dois garfos ficam destacados, com os marcadores E/D;
  - um texto mostra os donos (por exemplo, "G1: com P1 · G2: livre").
- Em caso de impasse, setas na mesa mostram a cadeia de espera, e o aluno pode percorrê-la passo a passo.
- As animações apenas refletem eventos já decididos pelo motor.

### 5.3 Painel de código

- Título: **"Código de P2"**, sempre do filósofo inspecionado.
- **Abas Blocos e Java.** Trocar de aba preserva missão, estado da mesa, filósofo inspecionado e passo.
- **Blocos.** São somente leitura e feitos com componentes React próprios, sem Blockly.
  - O encaixe e o recuo mostram a ordem das instruções e o `try/finally`.
  - Nas instruções de TryLock, o bloco tem dois ramos, "conseguiu" e "falhou", e o caminho de falha fica sempre visível.
- **Java:** destaca a linha ou o intervalo correspondente ao `pc` do filósofo inspecionado.
- **Identificador estável.** Cada operação tem um ID (N1…T5) mapeado para o bloco e para as linhas do Java. Reformatar o código não muda o comportamento.
- **Destaque.** O código destaca a **próxima instrução do filósofo inspecionado** e, quando ele acabou de agir, a instrução que executou.
  - Se o foco está em P2 e P3 recebe a vez, o destaque do código de P2 não se move.
  - Só a faixa de "Último a agir: P3" muda, e um link "ver código de P3" fica disponível.

### 5.4 Controles

- **Avançar um passo**, **Executar/Pausar** e **Reiniciar**. A plataforma começa em pausa.
- **Velocidade:** um controle de velocidade só altera o intervalo entre passos e a duração das animações. O resultado não muda.
- **Execução automática:** chama a mesma função do botão de passo.
- **Cancelamento:** Reiniciar, trocar de estratégia ou sair do laboratório cancela os temporizadores pendentes. Use um token de geração: um passo agendado de uma rodada antiga é descartado.
- **Reiniciar:** libera os cinco garfos, zera os `pc` e limpa o histórico da rodada. O progresso das missões é preservado.

### 5.5 Comparação

- **"Comparar com a mesma sequência de turnos":** reaplica a lista de turnos já executada a uma mesa nova, usando outra estratégia.
- **Formato na v1:** duas colunas de histórico, lado a lado. A primeira diferença entre elas fica destacada.
  - Um botão "ver este passo na mesa" carrega o estado daquele passo, sem duplicar o renderizador 3D.
  - A ordem de turnos permanece **idêntica**, mesmo que os caminhos divirjam. Um turno de filósofo bloqueado registra "continua aguardando".
- **Contra o impasse:** a comparação percorre a lista inteira, mesmo que uma das estratégias chegue ao impasse.

### 5.6 Feedback e histórico

- **Última ação**, em uma frase, abaixo da mesa:
  - "Passo 3 · P0 tentou pegar G1. G1 está com P1. A tentativa falhou."
  - Dicas que dependem do estado atual ("Agora P4 também pode tentar pegá-lo") aparecem **somente aqui** e somem quando deixam de ser verdade.
- **Histórico:**
  - lista curta, rolável e navegável por passo;
  - cada linha guarda só fatos (passo, filósofo, instrução, garfo, resultado, dono);
  - clicar numa linha permite ver o estado daquele passo.
- **Glossário contextual:** termos sublinhados abrem uma definição curta. Os termos são:
  - thread;
  - recurso compartilhado;
  - exclusão mútua;
  - lock e `ReentrantLock`;
  - aquisição bloqueante e tentativa (`tryLock`);
  - seção crítica;
  - condições de Coffman;
  - deadlock, livelock e starvation.

### 5.7 Acessibilidade

- Todos os controles, a seleção de filósofos e as respostas por clique funcionam pelo teclado, com foco visível. As setas percorrem os filósofos e os garfos.
- O estado sempre combina **cor, rótulo e ícone**.
- **Equivalente textual da mesa:** uma tabela com filósofo, estado, garfos em posse, recurso aguardado e próxima instrução.
  - Ela também responde às perguntas de "apontar na cena".
  - Serve de alternativa quando WebGL não estiver disponível.
- `prefers-reduced-motion`: as animações viram transições instantâneas.
- Eventos novos são anunciados numa região `aria-live="polite"`.

## 6. Critérios de aceite

| Critério | Como verificar |
|---|---|
| **Fidelidade** | Teste automatizado das sequências A–F da seção 4.7, com eventos exatos. Em todo passo, verificar as invariantes da seção 4.2. Incluir a falha de TryLock no passo 3 da sequência C. |
| **Sincronização** | Pausar logo após a falha da sequência C (passo 3). A mesa, o bloco, o Java (T2 → próxima T5) e o histórico devem concordar que G0 está com P0. Avançar P0 uma vez e verificar a devolução. |
| **Reprodutibilidade** | Mesma estratégia, mesmo estado inicial e mesma lista de turnos (ou a mesma semente) produzem o mesmo histórico em duas execuções, com qualquer velocidade. |
| **Controles** | Pausar, reiniciar durante a reprodução, trocar de aba, inspecionar outro filósofo e trocar de estratégia. Nenhum passo atrasado de uma rodada pode entrar na seguinte. |
| **Java válido** | Compilar uma vez as três classes com `javac`, fora da plataforma, e registrar no README que o código foi conferido. |
| **Didática** | Um estudante faz uma previsão, provoca o impasse e explica a diferença entre ficar bloqueado e desistir de uma tentativa. Registrar o que ele explicou e em que etapa precisou de dica. |
| **Interface** | Com a cena pausada, o estudante aponta quem agiu, a linha correspondente, o garfo solicitado e quem o segura. Anotar e corrigir qualquer pista ambígua. |
| **Usabilidade** | Um colega inicia uma missão, avança, compara estratégias e retoma a trilha sem orientação verbal. Repetir usando só o teclado e numa tela estreita. Registrar os obstáculos. |

**Testes automatizados:**
- Vitest para o motor (seção 4.7 completa).
- Pelo menos um teste Playwright de ponta a ponta, que percorre a mesa (pelo equivalente textual), troca entre Blocos e Java e conclui a Missão 1.

O relatório separa as **verificações de software** das **avaliações com estudantes**. Resultados com usuários só são relatados depois de as sessões acontecerem.

## 7. Organização técnica

**Stack:** TypeScript, React e Vite, com `@react-three/fiber` e `@react-three/drei` para a mesa. Vitest e Testing Library cobrem a unidade, e Playwright cobre a integração. O progresso fica em `localStorage`, com leitura e escrita protegidas por `try/catch`.

**Estrutura sugerida:**

```
src/
  engine/      tipos, programas por estratégia (instruções N/O/T), step(), escalonadores, diagnóstico, invariantes
  content/     missões (roteiro, perguntas, feedback), glossário, Java e blocos mapeados por ID de instrução
  state/       store da rodada (transitória) separada do progresso pedagógico (persistido)
  scene/       mesa 3D (só lê eventos e estado)
  ui/          trilha, laboratório, painel de código, controles, histórico, comparação, mesa textual
tests/         engine (Vitest), e2e (Playwright)
docs/          esta especificação
```

**Contrato do motor:** `step(estado, estrategia, filosofo) → { estado, evento }` é uma função pura. Cada evento tem:

```ts
{ passo, filosofo, instrucao /* ex. 'T2' */, acao /* lock | tryLock | comer | unlock */,
  garfo?, resultado /* obteve | aguarda | continua_aguardando | falhou | devolveu | comeu */,
  donoDoGarfo?, refeicoes, impasse?: string[] }
```

**O motor é a única fonte de verdade.** Mesa, blocos, Java, histórico e missões apenas consomem estado e eventos. Uma animação nunca decide quem conseguiu um lock.

**Ordem de entrega:**
1. **Motor e testes:** modelo de instruções, invariantes, escalonadores e sequências A–F passando.
2. **Missão 1 de ponta a ponta:** mesa 3D simples, estratégia Ingênua, botão de passo, histórico, Blocos e Java sincronizados, perguntas e progresso.
3. **Estratégias e trilha completas:** Par/ímpar, TryLock, missões 2 e 3, execução automática, escalonador com semente e comparação.
4. **Validação para a apresentação:**
   - revisão de acessibilidade e leiaute responsivo;
   - teste Playwright;
   - conferência do Java com `javac`;
   - README com comandos reais de instalação, execução e testes, explicação do modelo e roteiro da banca.
5. **Extensões opcionais**, se houver tempo (seção 8).

**Roteiro para a banca:**
1. Abra a trilha e faça uma previsão com a turma.
2. Provoque o impasse e siga a cadeia de espera na mesa.
3. Repita os turnos em Par/ímpar e aponte a primeira diferença no Java: P1, passo 2.
4. Termine no TryLock, pausando entre a falha e a devolução.
5. Peça à turma que diga quem segura G0 naquele instante antes de avançar o último passo.
6. Opcional: rode o TryLock em ordem circular e mostre o contador subindo sem refeições.

## 8. Extensões opcionais (fora do escopo mínimo)

- **Missão bônus "Educados demais" (livelock):**
  1. A plataforma roda TryLock em ordem circular (sequência F) por dois ciclos e pergunta: "Isto é um impasse?" A resposta correta é não: todos estão agindo, mas ninguém come.
  2. O aluno troca para o escalonador aleatório com uma semente fixa, verificada nos testes, que gera uma refeição.
  3. A conclusão é que aleatoriedade quebra a simetria.
- **Estratégia "Garçom" (`Semaphore`):** liga o projeto à aula de semáforos. No máximo quatro filósofos se sentam ao mesmo tempo, o que quebra a espera circular.

  ```java
  static final Semaphore garcom = new Semaphore(4);
  // run():
  while (true) {
      pensar();
      garcom.acquireUninterruptibly();     // W1  sem vaga → aguarda
      try {
          esquerdo.lock();                 // W2
          try {
              direito.lock();              // W3
              try {
                  comer();                 // W4
              } finally {
                  direito.unlock();        // W5
              }
          } finally {
              esquerdo.unlock();           // W6
          }
      } finally {
          garcom.release();                // W7
      }
  }
  ```

  Em ordem circular, P4 aguarda vaga e P3 consegue os dois garfos e come no passo 19. O protótipo do motor confirmou esse resultado. Para essa estratégia, o grafo de espera precisa tratar a espera por vaga, que não tem um dono único. Basta a regra "nenhum executável" da seção 4.6.
- **Modo apresentação:** fonte e controles maiores e paleta de alto contraste para o projetor.

## 9. Decisões em aberto

- **Prazo de entrega e tamanho do grupo:** definem se a seção 8 entra.
- **Nome e identidade visual da plataforma.**
