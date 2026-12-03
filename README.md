<p align="center">
  <img src="docs/capturas/readme/emblema.svg" alt="Emblema da Mesa dos Filósofos: a mesa vista de cima, com cinco lugares e cinco garfos" width="120" />
</p>

<h1 align="center">Mesa dos Filósofos</h1>

<p align="center">
  <strong>O Jantar dos Filósofos, passo a passo.</strong><br />
  Uma plataforma didática para ver threads disputando recursos compartilhados, um passo de cada vez.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-6E1A2C?logo=react&logoColor=white" />
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-6E1A2C?logo=typescript&logoColor=white" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-r187-6E1A2C?logo=threedotjs&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-6E1A2C?logo=vite&logoColor=white" />
  <img alt="Testes: Vitest" src="https://img.shields.io/badge/testes-Vitest-009640?logo=vitest&logoColor=white" />
</p>

<p align="center">
  <a href="#começar-em-1-minuto">Começar</a> ·
  <a href="#o-que-você-encontra">O que você encontra</a> ·
  <a href="#roteiro-para-a-aula">Roteiro para a aula</a> ·
  <a href="#como-a-simulação-funciona">Como funciona</a> ·
  <a href="#para-quem-desenvolve">Para quem desenvolve</a>
</p>

<p align="center">
  <img src="docs/capturas/readme/inicio.png" alt="Tela inicial: barra em vinho escuro com meandro grego, o título O Jantar dos Filósofos, passo a passo, as ações Começar e Simulação livre, a mesa posta com os filósofos P0 a P4 entre os garfos de bronze G0 a G4 e o cardápio das simulações" width="900" />
</p>

---

## Por que existe

Concorrência é difícil de ver: o impasse acontece em milissegundos, dentro da JVM, sem deixar rastro. A **Mesa dos Filósofos** desacelera o problema clássico até a escala de uma aula. Cada filósofo é uma **thread**, cada garfo é um **`ReentrantLock`**, e cada clique avança **uma instrução**. Assim, a turma enxerga o momento exato em que o ciclo de espera se fecha.

| Para quem | O que leva |
|---|---|
| **Estudantes** de Desenvolvimento de Software para Concorrência | Uma imagem mental de *deadlock*, *livelock* e das condições de Coffman, ligada ao código Java. |
| **Professores** | Cinco simulações reproduzíveis em sala, com pausa, volta e notas nos momentos-chave. |

> [!NOTE]
> **Simulação passo a passo de um exemplo em Java.** Nada roda numa JVM. Um motor determinístico em TypeScript simula o código Java exibido, um evento por passo. A ordem dos turnos vem da simulação ou do escalonador didático e **não** representa o escalonador real da JVM.

## Começar em 1 minuto

Requer **Node.js 20 ou superior** (testado com Node 24).

```bash
npm install   # instala as dependências
npm run dev   # abre em http://localhost:5173
```

Depois, na tela inicial:

1. **Escolha uma simulação** no índice. A ordem sugerida vai do impasse ao livelock.
2. **Avance passo a passo** com o botão **Passo** ou a tecla `→`, ou pressione **Reproduzir**.
3. **Observe a mesa e o código** juntos. O bloco em execução fica destacado.

O botão **Conhecer a plataforma**, no topo, apresenta cada área da tela.

## O que você encontra

### Simulações prontas

Cinco cenários com a ordem de turnos fixa. Cada um tem o que observar, notas nos passos-chave e uma conclusão que liga o cenário às condições de Coffman.

| # | Simulação | Conceito | Passos |
|:-:|---|---|:-:|
| 1 | Impasse na estratégia Ingênua | Deadlock | 10 |
| 2 | Ingênua sem impasse | Escalonamento | 10 |
| 3 | Par/ímpar quebra o círculo | Espera circular | 11 |
| 4 | TryLock: solta e tenta de novo | Posse e espera | 13 |
| 5 | TryLock em sincronia: livelock | Livelock | 30 |

<p align="center">
  <img src="docs/capturas/readme/impasse.png" alt="Simulação 1 no passo 10: os cinco filósofos em impasse na mesa 3D sobre o tapete vinho com meandro, a cadeia P0 → P1 → P2 → P3 → P4 → P0 abaixo da cena, a linha do tempo e a simposiarca narrando a conclusão sobre as condições de Coffman" width="900" />
  <br />
  <sub><b>Simulação 1, passo 10.</b> O ciclo de espera fecha. A cena, a frase do evento, a linha do tempo e a narração contam a mesma coisa.</sub>
</p>

### Mesa, código e narração na mesma tela

- **Mesa 3D animada.** Cada evento do motor vira um gesto: a mão alcança o garfo, o garfo viaja até o novo dono, quem está bloqueado mantém o braço estendido e quem come leva a mão ao prato. Cartões mostram nome, estado e saciedade, e linhas tracejadas indicam qual garfo cada um quer.
- **Código sincronizado.** As abas **Blocos** e **Java** acompanham o passo, com selos para *próxima*, *executou*, *aguardando* e *falhou*, e um painel no estilo de depurador com o estado de cada thread.
- **Narração.** A **simposiarca**, anfitriã do banquete, explica cada momento importante, e a seção **O que observar** guia a atenção antes de começar.
- **Reprodução.** Reproduzir, pausar, avançar, voltar, reiniciar e três velocidades (0,5×, 1×, 2×). A linha do tempo, colorida pelo resultado de cada passo, deixa saltar para qualquer ponto.

### Simulação livre

Escolha a estratégia (**Ingênua**, **Par/ímpar** ou **TryLock**), o escalonador (circular ou aleatório, com semente) e quem age em cada passo. Serve para provocar ou evitar um impasse.

<p align="center">
  <img src="docs/capturas/readme/simulacao-livre.png" alt="Simulação livre: seletor de estratégia, mesa 3D com todos pensando, controles de reprodução e o painel de blocos com a próxima instrução destacada" width="900" />
</p>

### Comparar estratégias

Na aba **Comparar estratégias**, duas estratégias correm com a mesma ordem de turnos, lado a lado, com a primeira diferença destacada.

<p align="center">
  <img src="docs/capturas/readme/comparar.png" alt="Tabela que compara a estratégia Par/ímpar com a Ingênua na mesma ordem de turnos, com a primeira diferença no passo 2 destacada" width="900" />
</p>

### Feita para estudar em qualquer tela

<table>
  <tr>
    <td width="300" align="center">
      <img src="docs/capturas/readme/celular.png" alt="A simulação do impasse no celular, com a mesa, a cadeia de espera e a linha do tempo empilhadas" width="260" />
    </td>
    <td>
      <ul>
        <li><b>Responsiva:</b> no celular, a mesa, o evento e os controles se empilham, sem rolagem horizontal.</li>
        <li><b>Acessível:</b> foco visível em todos os controles, estados sempre com ícone, texto e cor, e contraste de pelo menos 4,5:1 no texto.</li>
        <li><b>Mesa em texto:</b> a mesma informação da cena 3D numa tabela, para leitores de tela e para navegadores sem WebGL.</li>
        <li><b>Teclado:</b> <code>Espaço</code> reproduz, <code>→</code> avança, <code>←</code> volta e <code>R</code> reinicia.</li>
        <li><b>Movimento reduzido:</b> respeita <code>prefers-reduced-motion</code>.</li>
        <li><b>Glossário:</b> cada termo técnico abre a definição sem sair da tela.</li>
      </ul>
    </td>
  </tr>
</table>

## Roteiro para a aula

Uma sequência que vai do problema às soluções:

1. **Impasse na estratégia Ingênua.** Pressione Reproduzir e pause no passo 5. Peça à turma uma previsão.
2. Continue até o passo 10 e use **Seguir a cadeia** para percorrer o ciclo.
3. **Ingênua sem impasse.** É o mesmo código, com outra ordem de turnos.
4. **Par/ímpar quebra o círculo.** Mostre a primeira diferença no passo 2, de preferência na aba **Comparar estratégias**.
5. **TryLock: solta e tenta de novo.** Pause entre os passos 3 e 4 e pergunte quem segura G0.
6. **TryLock em sincronia: livelock.** Feche aqui: muita atividade e nenhuma refeição.

## Como a simulação funciona

- Para Pi, o garfo esquerdo é **Gi** e o direito é **G(i+1) mod 5**. Na mesa, a numeração segue o sentido anti-horário visto de cima, com P0 mais perto da câmera.
- **Um turno executa exatamente uma instrução e gera um evento.** `pensar()` não gasta turno. `comer()` e cada `unlock()` gastam um turno cada.
- **`lock()`:** se o garfo estiver ocupado, o filósofo fica aguardando na mesma instrução.
- **`tryLock()`:** a falha é um evento próprio, e a devolução do primeiro garfo acontece no passo seguinte.
- **O motor é a única fonte de verdade.** `passo(estado, filosofo)` é uma função pura. A cena 3D só anima o que o motor já decidiu, e a velocidade das animações não muda o resultado.

A especificação original está em [`docs/especificacao-jantar-dos-filosofos.md`](docs/especificacao-jantar-dos-filosofos.md). Nesta versão, as missões com perguntas deram lugar às simulações prontas.

## Para quem desenvolve

<details>
<summary><b>Comandos</b></summary>

```bash
npm run dev      # servidor de desenvolvimento em http://localhost:5173
npm test         # testes do motor e da narração (Vitest)
npm run build    # checagem de tipos e build de produção em dist/
npm run preview  # serve o build de produção
```

</details>

<details>
<summary><b>Estrutura do código</b></summary>

```
src/engine/    motor puro: tipos, programas por estratégia, passo(), escalonadores, diagnóstico
src/content/   simulações prontas, Java e blocos mapeados por ID, glossário, textos dos eventos
src/state/     estado da rodada e armazenamento local
src/scene/     mesa 3D animada (react-three-fiber) e rótulos projetados
src/ui/        início, laboratório, player, painel de código, histórico, comparação, tour
src/tokens.css sistema visual: cores OKLCH, tipografia, espaçamento e movimento
tests/         testes do motor, das simulações prontas e da narração
```

</details>

<details>
<summary><b>Sistema visual</b></summary>

O design system **Simpósio** traz o tema para a interface: o jantar dos filósofos como um banquete grego.

- **Cores:** tokens em OKLCH em [`src/tokens.css`](src/tokens.css). Toalha de linho cru no fundo, tinta sépia no texto e o **vinho** como único sinal de ação. Terracota, bronze e oliva ficam nos ornamentos. A barra superior e o rodapé usam o vinho mais escuro.
- **Tipografia:** títulos em **Cormorant Garamond** e texto em **Alegreya Sans**, as duas servidas pelo próprio projeto (`@fontsource`), e código em monoespaçada.
- **Assinatura:** o **meandro grego** sob a barra superior, no rodapé e no tapete da cena 3D. Na página inicial, as simulações formam um **cardápio**, com pratos de I a V.
- **Cena 3D:** o salão segue a mesma paleta, com luz quente de velas, piso em mosaico de terracota, oliveiras e uvas na mesa. Uma vinheta sépia esconde o vazio ao redor do diorama.
- **Superfícies:** fios finos no lugar de sombras, espaçamento numa escala de 4 px e raios de 5 px nos controles e 8 px nos cartões.
- **Verificação:** o lint da skill Hallmark (`node .claude/skills/hallmark/scripts/sloplint.mjs src --scope app`) confere contraste, foco, tokens e animações.

</details>

<details>
<summary><b>Verificações</b></summary>

**Automatizadas** (`npm test`, 24 testes):
- as sequências de referência da especificação, com os eventos exatos e as invariantes conferidas a cada passo;
- cada simulação pronta termina como prometido (impasse, refeição ou livelock);
- a narração acompanha o passo exibido.

**Manuais no navegador** (desktop 1440×900 e celular 390×844):
- início, reprodução do impasse e saltos na linha do tempo;
- animações de alcance e de espera;
- ausência de rolagem horizontal no celular.

**Ainda não feito:**
- teste de integração com Playwright;
- compilação do Java exibido com `javac`;
- sessões com estudantes.

</details>

---

<p align="center">
  <sub>Projeto acadêmico da disciplina <b>Desenvolvimento de Software para Concorrência</b>, Universidade de Rio Verde (UniRV).</sub>
</p>
