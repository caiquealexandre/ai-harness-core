# ai-harness-core

[English](README.md) · **Português**

Tudo o que eu uso para programar com agentes no Claude Code, instalável com um comando,
mais 14 skills que conduzem um projeto do computador vazio à manutenção em produção.

- **Um instalador por perfis.** Escolha o que quer (`core`, `review`, `frontend`…) e ele
  traz cada plugin e skill do repositório de origem.
- **14 skills de desenvolvimento.** Uma para cada momento do projeto: preparar a máquina,
  criar o projeto, desenvolver, revisar, publicar, corrigir, decidir o próximo passo.
- **Modelos opcionais** de `CLAUDE.md` e `settings.json`, aplicados com diff e só com a sua
  aprovação.

## Sumário

1. [Início rápido](#início-rápido)
2. [Desenvolvendo com as skills](#desenvolvendo-com-as-skills)
3. [O que é instalado](#o-que-é-instalado)
4. [Pré-requisitos](#pré-requisitos)
5. [Modelos opcionais](#modelos-opcionais)
6. [Outros agentes](#outros-agentes)
7. [Atualizar e desinstalar](#atualizar-e-desinstalar)
8. [Problemas comuns](#problemas-comuns)
9. [Créditos e licença](#créditos-e-licença)

## Início rápido

### Já uso o Claude Code

Dentro de uma sessão:

```
/plugin marketplace add caiquealexandre/ai-harness-core
/plugin install harness-core@ai-harness-core
/harness-core:setup
```

A skill `setup` pergunta quais perfis você quer, mostra o que vai instalar e instala.
Funciona em macOS, Linux, WSL e Windows nativo. Depois, abra uma sessão nova para os
plugins carregarem.

### Estou começando do zero

1. Instale o Claude Code pelo [instalador oficial](https://code.claude.com/docs/en/setup).
2. No terminal (macOS, Linux ou WSL), baixe o toolkit e abra o menu:

```bash
git clone https://github.com/caiquealexandre/ai-harness-core.git
cd ai-harness-core
./install.sh
```

O menu oferece conferir os pré-requisitos, instalar o perfil `core`, escolher perfis ou
instalar tudo. Se preferir uma linha só:

```bash
curl -fsSL https://raw.githubusercontent.com/caiquealexandre/ai-harness-core/main/install.sh | bash -s -- --profile core
```

3. Abra o Claude Code na pasta do seu projeto e rode `/harness-core:preparar-ambiente`
   para completar a máquina (editor, Node, Docker e o restante).

### Opções do instalador

| Comando | O que faz |
| --- | --- |
| `./install.sh` | Menu interativo |
| `./install.sh --check` | Confere os pré-requisitos e mostra como instalar o que falta. Não altera nada |
| `./install.sh --profile core,review` | Instala os perfis indicados |
| `./install.sh --profile all --with-prereqs` | Instala todos os perfis e também os pré-requisitos ausentes |
| `./install.sh --dry-run --profile all` | Mostra os comandos sem executar |
| `./install.sh --list` | Lista os perfis |
| `--yes` | Não pede confirmação |

O instalador pode ser rodado de novo quando quiser: o que já está instalado é pulado. O
script em si nunca escreve no seu `settings.json` nem no seu `CLAUDE.md`; o
`claude plugin install` só registra cada plugin em `enabledPlugins`.

## Desenvolvendo com as skills

Cada skill é um roteiro completo para um momento do projeto. Você chama, descreve o que
precisa e o agente conduz: primeiro alinha objetivo, escopo e critério de pronto com você
(é a skill `superpowers:brainstorming`), depois executa ou entrega a revisão.

```
/harness-core:<skill> <o que você precisa>
```

Elas só rodam quando você chama. Nenhuma dispara sozinha e nenhuma ocupa contexto enquanto
não é usada.

### O ciclo

```mermaid
flowchart TD
    A["1 · preparar-ambiente"] --> B["2 · criar-projeto"]
    B --> C["3 · aplicar-design-system"]
    C --> D["4 · desenvolver"]
    D --> E["5 · proteger-fluxos · revisar-seguranca · revisar-interface"]
    E --> F["6 · publicar"]
    F --> G["7 · manter: corrigir-bug · corrigir-lentidao · sanear-projeto"]
    G --> H["8 · decidir: revisar-arquitetura · avaliar-evolucao · avaliar-jev"]
    G --> D
    H --> D
```

Não é obrigatório seguir a ordem. Em um projeto que já existe, comece pela linha da tabela
que descreve a sua situação.

### Qual skill usar

| Estou nesta situação | Skill | O agente |
| --- | --- | --- |
| Computador novo, ou ambiente bagunçado | `preparar-ambiente` | executa |
| Tenho uma ideia e nenhuma linha de código | `criar-projeto` | executa |
| Exportei um sistema de design e quero ele no projeto | `aplicar-design-system` | executa |
| Quero uma funcionalidade, correção ou melhoria, do pedido à publicação | `desenvolver` | executa |
| Os fluxos importantes não têm teste | `proteger-fluxos` | executa |
| Quero achar e corrigir falhas de segurança | `revisar-seguranca` | executa |
| Quero saber onde a interface atrapalha quem usa | `revisar-interface` | só revisa |
| Vou colocar no ar: aplicação, banco, domínio e HTTPS | `publicar` | executa |
| Algo quebrou ou dá resultado errado | `corrigir-bug` | executa |
| Uma tela, consulta ou tarefa está lenta | `corrigir-lentidao` | executa |
| O projeto acumulou sobras e dependências sem uso | `sanear-projeto` | executa |
| Mexer no código ficou difícil e não sei por quê | `revisar-arquitetura` | só revisa |
| Estou em dúvida se preciso de fila, cache ou outro banco | `avaliar-evolucao` | só revisa |
| Quero saber se o Jev faz sentido no meu projeto | `avaliar-jev` | só revisa |

"Só revisa" quer dizer que a skill entrega diagnóstico e recomendações e não altera o
projeto. O [guia das skills](docs/skills.pt-BR.md) traz, para cada uma, quando usar, um
exemplo de chamada e o que ela entrega.

### Um exemplo, do pedido ao commit

```
/harness-core:desenvolver exportar o relatório mensal em CSV, respeitando o filtro de período e o que cada perfil pode ver
```

1. **Alinhamento.** O agente lê o código envolvido e faz as perguntas que mudam o resultado:
   quais colunas, o que acontece com um período sem dados, quem pode exportar. Ele também
   lista o que vai fazer fora da sua máquina (commit e push). Você aprova.
2. **Plano.** Etapas pequenas, cada uma com a verificação que prova que funcionou.
3. **TDD.** Teste que falha pelo motivo certo, implementação mínima, refatoração com tudo verde.
4. **Cinco revisões**, cada uma com um foco: funcionamento, arquitetura, segurança, testes e
   diff final. Achado confirmado é corrigido antes da revisão seguinte.
5. **Verificação e publicação.** Critérios de aceite conferidos, suíte rodada, commit e push.
   Se a `main` for protegida, o agente abre um pull request.

Você acompanha e decide; depois da aprovação inicial, ele só para se surgir uma decisão nova
que mude escopo, custo ou risco.

### Autorização

Chamar uma skill e aprovar o alinhamento inicial autoriza a execução inteira. Por isso as
skills que agem fora da sua máquina (push, deploy, criação de conta)
listam essas ações logo no início, uma vez, para você aprovar sabendo o que vem.

## O que é instalado

| Perfil | Para quê | Conteúdo |
| --- | --- | --- |
| `core` (padrão) | O mínimo para trabalhar com harness | harness-core, superpowers, aia-harness, caveman, ponytail, context7 |
| `review` | Qualidade e revisão | code-review, pr-review-toolkit, security-guidance, review-loop, commit-commands, feature-dev, hookify, claude-md-management, claude-code-setup, github |
| `codex` | Um segundo agente para delegar e revisar | codex |
| `memory` | Memória entre sessões | claude-mem, obsidian |
| `frontend` | Interface e animação | frontend-design, ui-ux-pro-max, gsap-skills e 16 skills (React, animação, Three.js, SVG) |
| `lsp-typescript`, `lsp-python`, `lsp-java`, `lsp-csharp`, `lsp-php` | Inteligência de código por linguagem | um plugin de LSP cada |
| `cerebro` | Um segundo cérebro em Obsidian, o mesmo para todos os projetos | cerebro (hooks, servidor MCP, esqueleto de vault) |
| `extras` | O resto | marketing-skills, drawio-skill, find-skills |
| `all` | Tudo acima | |

O [catálogo de ferramentas](docs/tools.pt-BR.md) explica cada item, com repositório e
licença. Nada de terceiros é copiado para cá: o instalador busca tudo na origem.

Cada perfil é um arquivo de texto em
[`plugins/harness-core/profiles/`](plugins/harness-core/profiles/), uma linha por item. Para
montar o seu, copie um deles e edite.

### O perfil `cerebro`

O `cerebro` é um segundo plugin deste marketplace. Ele dá ao Claude Code uma memória de
longo prazo num vault Obsidian, o mesmo para todos os seus projetos: cada sessão começa
com o índice do que você já aprendeu, em qualquer projeto, e termina registrando o que
vale guardar. Precisa do `uv` e do Node.js 18 ou mais novo, e pede a pasta do vault:

```
/plugin configure cerebro@ai-harness-core
/cerebro:setup
```

O `/cerebro:setup` cria o esqueleto do vault quando a pasta é nova. Enquanto a pasta não
for informada, o plugin fica desligado e avisa em uma linha no início de cada sessão. Ele
acrescenta contexto a toda sessão e faz uma chamada ao modelo em segundo plano quando a
sessão termina: o [README do plugin](plugins/cerebro/README.pt-BR.md) traz o custo em
tokens e como desligar cada parte.

## Pré-requisitos

| Programa | Nível | Para quê |
| --- | --- | --- |
| git | obrigatório | Tudo |
| Claude Code | obrigatório | O agente e o gerenciador de plugins |
| Node.js | recomendado | `npx skills` e hooks de vários plugins |
| GitHub CLI | recomendado | Pull requests e publicação |
| uv | recomendado | Servidores MCP escritos em Python, como o do perfil `cerebro` |
| RTK | recomendado | Reduz a saída de comandos antes de chegar ao agente |
| Codex CLI | recomendado | Perfis `codex` e `review` |
| Agent Browser | recomendado | A skill `revisar-interface` |

`./install.sh --check` mostra o que falta e o comando oficial de cada item.
`--with-prereqs` instala os ausentes via Homebrew ou apt, confirmando um por um. O que não
existir neles fica pendente, com o comando oficial para você rodar.

Quando a ferramenta pede um passo depois de instalada, o instalador avisa e deixa esse passo
com você: o Agent Browser só navega depois de `agent-browser install`, que baixa o navegador.

## Modelos opcionais

A skill `setup` oferece dois modelos. Eles são mesclados ao que você já tem, nunca
substituem o arquivo: a skill faz uma cópia de segurança, mostra o diff e só grava depois
da sua aprovação.

- [`settings.json`](plugins/harness-core/templates/settings.json): modo `acceptEdits` e uma
  lista de negação para `git push --force`, `git reset --hard`, leitura de `.env` e de
  `~/.ssh`. Só a chave `permissions` é tocada. Não há `bypassPermissions`.
- [`CLAUDE.md`](plugins/harness-core/templates/CLAUDE.md): divisão de trabalho entre o Claude
  (planeja, decide, revisa) e o Codex (executa tarefas delimitadas). Oferecido apenas se o
  perfil `codex` estiver instalado.

As regras de negação são uma conveniência, não uma barreira de segurança: um comando Bash
escrito de outro jeito pode escapar, e uma regra de `Read` não impede a leitura do mesmo
arquivo pelo Bash.

## Outros agentes

As skills seguem o formato aberto `SKILL.md` e podem ser instaladas em Codex, Cursor e
outros agentes com o CLI [`skills`](https://github.com/vercel-labs/skills):

```bash
npx skills add caiquealexandre/ai-harness-core
```

Fora do Claude Code vale o melhor esforço:

- A descrição de cada skill fica no contexto do agente, e ele pode acioná-la sem você pedir.
  As skills com efeito externo dizem na descrição que só devem ser usadas a pedido.
- O instalador de plugins e a skill `setup` são só para o Claude Code.
- As skills pressupõem o Superpowers instalado no agente.

## Atualizar e desinstalar

```bash
claude plugin marketplace update ai-harness-core
claude plugin update harness-core@ai-harness-core
```

```bash
claude plugin uninstall harness-core@ai-harness-core
claude plugin marketplace remove ai-harness-core
```

Os plugins de terceiros são independentes: atualize ou remova cada um pelo próprio
`claude plugin`, ou pelo menu `/plugin` dentro do Claude Code.

## Problemas comuns

| Sintoma | O que fazer |
| --- | --- |
| A skill não aparece depois de instalar | Abra uma sessão nova ou rode `/reload-plugins` |
| O agente diz que `superpowers:brainstorming` não está disponível | Instale o perfil `core`; as skills não simulam o Superpowers |
| `npx: command not found` ao instalar skills avulsas | Instale o Node.js; os plugins são instalados mesmo sem ele |
| Um item falhou no meio da instalação | Os outros continuam. Rode de novo: o que já entrou é pulado |
| `revisar-interface` informa que não há navegador | Instale o Agent Browser (`./install.sh --check` mostra como) e rode `agent-browser install`, que baixa o navegador |
| Plugin de LSP instalado, mas sem diagnósticos | Falta o servidor de linguagem na máquina; o plugin informa qual |

## Créditos e licença

As 14 skills foram escritas do zero, com texto próprio, inspiradas nos prompts do curso de
Matheus Gomes em [soumatheusgomes/curso-vibecoding](https://github.com/soumatheusgomes/curso-vibecoding).
O fluxo de cada skill segue o do prompt correspondente; o [guia das skills](docs/skills.pt-BR.md)
aponta o original de cada uma e o que muda. Nenhum texto do curso é reproduzido aqui.

Os plugins e skills que os perfis instalam pertencem aos seus autores e ficam nos
repositórios de origem, listados no [catálogo de ferramentas](docs/tools.pt-BR.md).

Este repositório é distribuído sob a [licença MIT](LICENSE).
