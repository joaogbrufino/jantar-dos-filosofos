# Mesa dos Filósofos

Plataforma web didática, em português do Brasil, para quem está começando a estudar concorrência. O tema é o **Jantar dos Filósofos**. Cada filósofo é uma thread, cada garfo é um `ReentrantLock`, e o aluno acompanha passo a passo, na mesa 3D e no código, quem agiu, qual instrução executou e por que o garfo mudou de mão.

> **Simulação passo a passo de um exemplo em Java.** Nada é executado numa JVM. Um motor determinístico em TypeScript simula o código Java exibido, um evento por passo. A ordem dos turnos vem da missão ou do escalonador didático e **não** representa o escalonador real da JVM.

A especificação completa está em [`docs/especificacao-jantar-dos-filosofos.md`](docs/especificacao-jantar-dos-filosofos.md).

## Como executar

Requer Node.js 20 ou superior. O projeto foi testado com Node 24.

```bash
npm install      # instala as dependências
npm run dev      # servidor de desenvolvimento em http://localhost:5173
npm test         # testes do motor (Vitest)
npm run build    # checagem de tipos + build de produção em dist/
npm run preview  # serve o build de produção
```

## O que existe neste MVP

| Área | Conteúdo |
|---|---|
| **Trilha** | 3 missões: Ingênua/impasse, Par/ímpar e TryLock. Cada uma tem objetivo, progresso salvo no navegador e as ações Começar, Continuar ou Rever. |
| **Missões** | Etapas de texto, ação (turnos roteirizados), **previsão**, pergunta comentada e **apontar na mesa** (clique no garfo ou no filósofo). Uma resposta errada gera uma dica observável; depois de dois erros, o elemento certo brilha na mesa. |
| **Mesa 3D** | Cinco filósofos e cinco garfos com rótulos sempre visíveis. Garfos em uso ficam na mão e na cor do dono. Os dois garfos do filósofo inspecionado são destacados com os marcadores E/D, e setas mostram as esperas, em vermelho quando há impasse. |
| **Código** | Abas **Blocos** e **Java**, sincronizadas com o passo. Os selos mostram a *próxima* instrução, a que *executou*, onde está *aguardando* e onde a tentativa *falhou*. Inclui o programa completo, recolhível. |
| **Controles** | Avançar um passo, Executar/Pausar, Reiniciar e velocidade. Na exploração: ordem circular ou aleatória com semente, e "Dar a vez a Pi". |
| **Diagnóstico** | Detecção de impasse por ciclo no grafo de espera, com "Seguir a cadeia". Um contador neutro mostra passos e tentativas falhas desde a última refeição. |
| **Detalhes** | Histórico navegável (clicar num passo reconstrói a mesa naquele instante), mesa em texto (alternativa acessível e substituta sem WebGL) e comparação de estratégias com a mesma ordem de turnos. |
| **Glossário** | Thread, lock, `lock()`/`tryLock()`, condições de Coffman, deadlock, livelock, starvation etc. |

## Modelo da simulação

- Para Pi, o garfo esquerdo é **Gi** e o direito é **G(i+1) mod 5**. Na mesa, a numeração segue o sentido anti-horário visto de cima, com P0 mais perto da câmera.
- **Um turno executa exatamente uma instrução e gera um evento.** `pensar()` não gasta turno. `comer()` e cada `unlock()` gastam um turno cada.
- **`lock()`:** se o garfo estiver ocupado, o filósofo fica aguardando na mesma instrução. Enquanto o garfo continuar ocupado, o escalonador automático não lhe dá a vez.
- **`tryLock()`:** a falha é um evento próprio. No TryLock, a falha no 2º garfo (T2) e a devolução do 1º (T5) acontecem em turnos separados.
- **Instruções com ID estável** (N1–N5, O1–O5, T1–T5) ligam o motor, os blocos, as linhas do Java e os testes.
- **O motor é a única fonte de verdade.** `passo(estado, filosofo)` é uma função pura. A cena 3D só desenha o estado e nunca decide quem pegou um lock.

## Estrutura

```
src/engine/    motor puro: tipos, programas por estratégia, passo(), escalonadores, diagnóstico
src/content/   Java e blocos mapeados por ID, missões, glossário, textos dos eventos
src/state/     rodada (estado transitório) e progresso das missões (localStorage)
src/scene/     mesa 3D (react-three-fiber) e rótulos projetados
src/ui/        trilha, laboratório, painel de código, controles, histórico, comparação
tests/         testes do motor
docs/          especificação
```

## Verificações

**Automatizadas** (`npm test`, 12 testes): as sequências de referência A–F da especificação, com os eventos exatos e as invariantes conferidas a cada passo. Também cobrem:
- a primeira diferença entre Ingênua e Par/ímpar;
- a ausência de impasse em Par/ímpar em 10 mil passos aleatórios;
- a reprodutibilidade por semente;
- a imutabilidade de `passo()`.

**Manuais no navegador** (desktop 1366×900 e celular 375×812):
- a Missão 1 completa, respondendo tanto pela mesa 3D quanto pela mesa em texto;
- a pausa da Missão 3 entre a falha e a devolução, em que mesa, Java e última ação concordam que G0 continua com P0;
- a exploração em TryLock com a comparação contra a Ingênua;
- ausência de rolagem horizontal no celular.

**Ainda não feito:**
- teste de integração com Playwright;
- compilação do Java exibido com `javac` (esta máquina não tem JDK);
- sessões com estudantes para os critérios de didática e usabilidade.

## Roteiro de demonstração

1. Abra a trilha e faça a previsão da Missão 1 com a turma.
2. Execute os 10 turnos, provoque o impasse e use **Seguir a cadeia**.
3. Na Missão 2, repita os turnos com Par/ímpar e mostre a primeira diferença: P1 pega G2. Use também a aba **Comparar**.
4. Na Missão 3, pause depois da falha de P0 e pergunte à turma quem segura G0 antes de avançar.
5. Opcional: no laboratório, rode TryLock em ordem circular e mostre o contador subindo sem refeições (livelock).
