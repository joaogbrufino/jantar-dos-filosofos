# Mesa dos Filósofos

Plataforma web didática, em português do Brasil, para quem está começando a estudar concorrência. O tema é o **Jantar dos Filósofos**: cada filósofo é uma thread e cada garfo é um `ReentrantLock`. A plataforma traz simulações prontas que podem ser reproduzidas em sala, com a mesa 3D animada a cada ação e o código sincronizado com o passo.

> **Simulação passo a passo de um exemplo em Java.** Nada é executado numa JVM. Um motor determinístico em TypeScript simula o código Java exibido, um evento por passo. A ordem dos turnos vem da simulação ou do escalonador didático e **não** representa o escalonador real da JVM.

A especificação original está em [`docs/especificacao-jantar-dos-filosofos.md`](docs/especificacao-jantar-dos-filosofos.md). Nesta versão, as missões com perguntas foram trocadas por simulações prontas.

## Como executar

Requer Node.js 20 ou superior. O projeto foi testado com Node 24.

```bash
npm install      # instala as dependências
npm run dev      # servidor de desenvolvimento em http://localhost:5173
npm test         # testes do motor (Vitest)
npm run build    # checagem de tipos + build de produção em dist/
npm run preview  # serve o build de produção
```

## O que a plataforma oferece

| Área | Conteúdo |
|---|---|
| **Simulações prontas** | 5 cenários com a ordem de turnos fixa: impasse na Ingênua, Ingênua sem impasse, Par/ímpar, TryLock com devolução e livelock do TryLock. Cada um traz o que observar, notas nos passos-chave e uma conclusão que liga o cenário às condições de Coffman. |
| **Reprodução** | Reproduzir/Pausar, avançar e voltar um passo, reiniciar e três velocidades (0,5×, 1×, 2×). Uma linha do tempo colorida pelo resultado de cada passo permite saltar para qualquer ponto. Atalhos de teclado: `Espaço`, `→`, `←`, `R`. |
| **Mesa 3D animada** | Cada evento do motor dispara uma animação: a mão alcança o garfo, o garfo viaja em arco até o novo dono, quem está bloqueado mantém o braço estendido, quem falha balança a cabeça e quem come leva a mão ao prato. Um pulso colorido marca cada ação, e setas de espera ficam vermelhas e pulsam no impasse. |
| **Bonecos SVG** | Cinco filósofos ilustrados em SVG, cada um com cabelo, barba e tom de pele próprios, e nove expressões ligadas ao estado: pensando, tentando, aguardando, impasse, falhou, comendo, mastigando, devolvendo e piscando. A mesma ilustração aparece no rosto 3D, que fica sempre de frente para a câmera, e nos avatares da interface. |
| **Cena 3D (diorama)** | Diorama de brinquedo com peças de plástico acetinado e bordas arredondadas. Os filósofos têm corpo inteiro: cabeça com nariz, olhos e boca em relevo, tronco que gira no quadril, braços articulados nos ombros, mãos em pinça e pernas dobradas sobre a cadeira. Cabelos, barbas, louros, coque e faixa são modelados em 3D. Tronco e cabeça seguem o eixo assento → prato, sem virar para a câmera. Cada garfo segue a mão correta do dono, deitado na mesa quando livre e em pé na mão quando em posse. Há placa de base com pinos, piso liso sob a mesa, sombras projetadas e de contato e iluminação clara. Os cartões ficam na periferia, com linha de ligação até a cabeça. As capturas de validação estão em `docs/capturas/`. |
| **Temas** | Taverna (barris, caixotes e tochas montados com peças) e Salão clássico (colunas e plantas). Os dois usam a mesma direção de arte. Cada filósofo tem um cartão com nome, estado e saciedade. Também há um balão "!" para quem espera, um anel de estado sob a cadeira e uma linha tracejada da mão até o garfo desejado. |
| **Simulação livre** | Escolha da estratégia, escalonador circular ou aleatório com semente e botões "Dar a vez" com o avatar de cada filósofo. |
| **Código** | Abas **Blocos** e **Java**, sincronizadas com o passo, com selos para *próxima*, *executou*, *aguardando* e *falhou*. |
| **Detalhes** | Histórico, mesa em texto (alternativa acessível e substituta sem WebGL) e comparação de estratégias com a mesma ordem de turnos. Contadores de refeições, passos sem refeição e tentativas falhas. |
| **Interface** | Ícones [Lucide](https://lucide.dev), raios de borda padronizados (8 px para cartões e 6 px para controles), estados sempre com ícone, rótulo e cor, tema claro e escuro, layout responsivo e respeito a `prefers-reduced-motion`. |

## Modelo da simulação

- Para Pi, o garfo esquerdo é **Gi** e o direito é **G(i+1) mod 5**. Na mesa, a numeração segue o sentido anti-horário visto de cima, com P0 mais perto da câmera.
- **Um turno executa exatamente uma instrução e gera um evento.** `pensar()` não gasta turno. `comer()` e cada `unlock()` gastam um turno cada.
- **`lock()`:** se o garfo estiver ocupado, o filósofo fica aguardando na mesma instrução.
- **`tryLock()`:** a falha é um evento próprio, e a devolução do 1º garfo acontece no passo seguinte.
- **O motor é a única fonte de verdade.** `passo(estado, filosofo)` é uma função pura. A cena 3D apenas anima o que o motor já decidiu, e a velocidade das animações não altera o resultado.

## Estrutura

```
src/engine/    motor puro: tipos, programas por estratégia, passo(), escalonadores, diagnóstico
src/content/   simulações prontas, Java e blocos mapeados por ID, glossário, textos dos eventos
src/state/     estado da rodada
src/scene/     mesa 3D animada (react-three-fiber) e rótulos projetados
src/ui/        galeria, laboratório, player, painel de código, histórico, comparação
tests/         testes do motor e das simulações prontas
```

## Verificações

**Automatizadas** (`npm test`, 17 testes):
- as sequências de referência da especificação, com os eventos exatos e as invariantes conferidas a cada passo;
- cada simulação pronta termina como prometido (impasse, refeição ou livelock).

**Manuais no navegador** (desktop e celular 375×812):
- galeria;
- reprodução do impasse;
- saltos na linha do tempo;
- animações de alcance e de espera;
- ausência de rolagem horizontal no celular.

**Ainda não feito:**
- teste de integração com Playwright;
- compilação do Java exibido com `javac`;
- sessões com estudantes.

## Roteiro de demonstração

1. Abra **Impasse na estratégia Ingênua** e pressione Reproduzir. Pause no passo 5 e peça à turma uma previsão.
2. Continue até o passo 10 e use **Seguir a cadeia** para percorrer o ciclo.
3. Abra **Ingênua sem impasse**: é o mesmo código com outra ordem de turnos.
4. Abra **Par/ímpar quebra o círculo** e mostre a primeira diferença no passo 2. A aba **Comparar estratégias** ajuda nisso.
5. Em **TryLock: solta e tenta de novo**, pause entre os passos 3 e 4 e pergunte quem segura G0.
6. Feche com **TryLock em sincronia: livelock**: muita atividade e nenhuma refeição.
