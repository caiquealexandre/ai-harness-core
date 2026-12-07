# Catálogo de ferramentas

[English](tools.md) · **Português**

Tudo o que os perfis instalam vem do repositório de origem de cada projeto. Nada de
terceiros é copiado para este repositório. A fonte única do que cada perfil contém são os
arquivos em [`plugins/harness-core/profiles/`](../plugins/harness-core/profiles/).

Licenças conferidas em 2026-11-27 pela API do GitHub. "Sem licença" quer dizer que o
repositório não declara uma: você pode instalar e usar, mas os direitos são do autor.

## `core` — o mínimo para trabalhar com harness

| Ferramenta | O que faz | Por que está no perfil | Origem | Licença |
| --- | --- | --- | --- | --- |
| harness-core | As 14 skills deste toolkit, `setup` e `commit-pt` | É o próprio toolkit | [caiquealexandre/ai-harness-core](https://github.com/caiquealexandre/ai-harness-core) | MIT |
| superpowers | Fluxo de trabalho disciplinado: alinhamento antes de construir, planos, TDD, revisão, verificação antes de concluir | Toda skill do toolkit começa por `superpowers:brainstorming` | [obra/superpowers](https://github.com/obra/superpowers) | MIT |
| aia-harness | Lê o projeto e monta o harness do Claude Code: hooks, regras, agentes, `settings.json`, `CLAUDE.md` por domínio | É o que transforma um repositório comum em um projeto pronto para agentes | [leandrosilvaferreira/claude-plugins-registry](https://github.com/leandrosilvaferreira/claude-plugins-registry) | Sem licença |
| caveman | Respostas curtas no chat, sem perder precisão técnica | Menos tokens de saída e menos texto para ler | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | Apache-2.0 |
| ponytail | Empurra o agente para a solução mais simples que funciona | Evita abstração e código que ninguém pediu | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | MIT |
| context7 | Servidor MCP com documentação atual de bibliotecas | O agente consulta a versão certa em vez de lembrar de cabeça | [upstash/context7](https://github.com/upstash/context7) | MIT |

## `review` — qualidade e revisão

Todos vêm de [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) (Apache-2.0), exceto `review-loop`.

| Ferramenta | O que faz |
| --- | --- |
| code-review | Revisão de pull request por vários agentes, filtrando falso positivo |
| pr-review-toolkit | Revisores especializados: testes, tratamento de erro, tipos, comentários, simplificação |
| security-guidance | Alerta de segurança durante a edição e revisão do diff ao final |
| commit-commands | Comandos de commit, push e abertura de PR |
| feature-dev | Fluxo de feature com agentes de exploração, arquitetura e revisão |
| hookify | Cria hooks a partir de regras em Markdown ou do que deu errado na conversa |
| claude-md-management | Audita e melhora arquivos `CLAUDE.md` |
| claude-code-setup | Analisa o projeto e recomenda automações do Claude Code |
| github | Servidor MCP oficial do GitHub (pede autenticação) |
| review-loop | Claude implementa, o Codex revisa de forma independente, Claude corrige. Origem: [hamelsmu/claude-review-loop](https://github.com/hamelsmu/claude-review-loop), sem licença. Exige o Codex CLI |

## `codex` — segundo agente

| Ferramenta | O que faz | Origem | Licença |
| --- | --- | --- | --- |
| codex | Delega tarefas e pede revisão ao Codex de dentro do Claude Code. Exige o Codex CLI e uma conta OpenAI | [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc) | Apache-2.0 |

## `memory` — memória entre sessões

| Ferramenta | O que faz | Origem | Licença |
| --- | --- | --- | --- |
| claude-mem | Guarda o que aconteceu nas sessões e traz de volta na seguinte. Tem recursos pagos opcionais | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | Apache-2.0 |
| obsidian | Skills para escrever notas, bases e canvas no formato do Obsidian | [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | MIT |

## `cerebro` — um segundo cérebro em Obsidian

| Ferramenta | O que faz | Origem | Licença |
| --- | --- | --- | --- |
| cerebro | Memória de longo prazo entre projetos num vault Obsidian: põe o índice do vault em cada sessão, registra a sessão quando ela termina, barra o acesso direto aos arquivos do vault e o desenha como um mapa | Este repositório, [`plugins/cerebro`](../plugins/cerebro/) | MIT |
| obsidian-mcp | O servidor MCP que o plugin declara. Lê e escreve no vault conferindo modelo, wikilink e slug. O `uvx` baixa o código, fixado por commit, quando o servidor sobe | [Swapo-Finance/obsidian-mcp](https://github.com/Swapo-Finance/obsidian-mcp) | MIT |

Precisa do `uv` e do Node.js 18 ou mais novo. O Obsidian em si é opcional, porque o vault é
Markdown puro. O plugin Extended Graph, da comunidade do Obsidian, também: o mapa o usa
para fixar as notas na visão de grafo.

## `frontend` — interface e animação

| Ferramenta | Tipo | O que faz | Origem | Licença |
| --- | --- | --- | --- | --- |
| frontend-design | plugin | Direção visual para interfaces que não parecem modelo pronto | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Apache-2.0 |
| ui-ux-pro-max | plugin | Base pesquisável de estilos, paletas, tipografia e diretrizes de UX | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT |
| gsap-skills | plugin | Skills oficiais do GSAP: tweens, timelines, ScrollTrigger, React | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | MIT |
| vercel-react-best-practices, web-design-guidelines | skills | Boas práticas de React e revisão de interface | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | Sem licença |
| animate, improve-animations | skills | Criar e auditar animações de interface | [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT |
| threejs-* (10 skills) | skills | Three.js: cena, geometria, materiais, luz, shaders, animação, interação | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | MIT |
| holographic-ui | skill | Componentes com visual holográfico | [Marvellbrazil/my-agentic-skills](https://github.com/Marvellbrazil/my-agentic-skills) | MIT |
| anatomy | skill | Figuras isométricas interativas em SVG para explicar sistemas | [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy) | MIT |

## `lsp-<linguagem>` — inteligência de código

Um perfil por linguagem, todos de [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) (Apache-2.0).
Cada plugin precisa do servidor de linguagem instalado na máquina; o próprio plugin informa qual.

| Perfil | Plugin | Servidor |
| --- | --- | --- |
| `lsp-typescript` | typescript-lsp | TypeScript Language Server |
| `lsp-python` | pyright-lsp | Pyright |
| `lsp-java` | jdtls-lsp | Eclipse JDT.LS |
| `lsp-csharp` | csharp-lsp | servidor de C# |
| `lsp-php` | php-lsp | Intelephense |

## `extras`

| Ferramenta | Tipo | O que faz | Origem | Licença |
| --- | --- | --- | --- | --- |
| marketing-skills | plugin | Skills de marketing: copy, SEO, e-mail, anúncios, lançamento | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | MIT |
| drawio-skill | skill | Gera diagramas draw.io a partir de texto ou código | [Agents365-ai/drawio-skill](https://github.com/Agents365-ai/drawio-skill) | MIT |
| find-skills | skill | Procura skills instaláveis para uma necessidade | [vercel-labs/skills](https://github.com/vercel-labs/skills) | MIT |

## Pré-requisitos

O instalador confere estes programas com `--check` e instala os ausentes com `--with-prereqs`.

| Programa | Nível | Para quê | Origem | Licença |
| --- | --- | --- | --- | --- |
| git | obrigatório | Tudo | [git-scm.com](https://git-scm.com/downloads) | GPL-2.0 |
| Claude Code | obrigatório | O agente e o gerenciador de plugins | [claude.com/claude-code](https://claude.com/claude-code) | Proprietária |
| Node.js | recomendado | `npx skills` e hooks de vários plugins | [nodejs.org](https://nodejs.org) | MIT |
| GitHub CLI | recomendado | Pull requests e publicação | [cli.github.com](https://cli.github.com) | MIT |
| uv | recomendado | Roda servidores MCP escritos em Python, como o do perfil `cerebro` | [astral-sh/uv](https://github.com/astral-sh/uv) | Apache-2.0 ou MIT |
| RTK | recomendado | Compacta a saída de comandos comuns antes de chegar ao agente | [rtk-ai/rtk](https://github.com/rtk-ai/rtk) | Apache-2.0 |
| Codex CLI | recomendado | Segundo agente, usado pelos perfis `codex` e `review` | [openai/codex](https://github.com/openai/codex) | Apache-2.0 |
| Agent Browser | recomendado | Navegação real em `revisar-interface`; depois de instalar, rode `agent-browser install` para baixar o navegador | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | Apache-2.0 |

## O que ficou de fora

- **Graphify**, citado no curso que inspirou as skills: não faz parte do setup do autor. Instale à parte se quiser.
