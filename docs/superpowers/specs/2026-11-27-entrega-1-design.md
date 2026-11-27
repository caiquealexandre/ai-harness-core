# ai-harness-core — design da entrega 1

Data: 2026-11-27 · Branch: `feat/entrega-1` · Status: aprovado em 2026-11-27

## Intenção

Repositório público que serve de porta de entrada para desenvolver com harness no
Claude Code. Quem chega do zero roda um comando, recebe as ferramentas que o Caique
usa no dia a dia e passa a ter 16 skills que guiam o ciclo inteiro de um projeto:
preparar a máquina, criar o projeto, desenvolver, revisar, publicar e manter.

Hoje esse setup exige conhecer 11 marketplaces, instalar 27 plugins um a um e copiar
prompts à mão de outro repositório. O toolkit troca isso por um comando e um guia.

## Objetivos

1. Instalar por perfil, com um comando, os plugins e skills de terceiros a partir dos
   marketplaces de origem.
2. Publicar 16 skills com texto próprio, inspiradas nos 16 prompts de
   `soumatheusgomes/curso-vibecoding` (commit `d9a56a6ceed4`), com o mesmo objetivo de
   cada prompt, cobrindo lacunas do original e sem custar mais tokens que ele.
3. READMEs ricos em inglês e pt-BR: quem lê sabe por onde começar e qual skill usar em
   cada situação.
4. Oferecer como opcionais: modelo de `CLAUDE.md` global, modelo de `settings.json`
   seguro e a skill `commit-pt`.

## Fora desta entrega

- Plugin `cerebro` (hooks + MCP Obsidian + regra): entrega 2, com design próprio. O
  marketplace já nasce preparado para receber um segundo plugin.
- Instalador de plugins para Codex, Cursor e outros agentes. Eles recebem só as skills,
  via `npx skills add`.
- `install.ps1`. Windows nativo é atendido pela skill `setup`.
- CI no GitHub Actions. Entra quando houver contribuição externa.

## O que faria isto falhar mesmo funcionando

- Frase copiada do curso dentro de uma skill.
- Skill que gasta mais tokens que o prompt original correspondente.
- Instalador que altera o sistema, o `settings.json` ou o `CLAUDE.md` de alguém sem
  mostrar o que vai fazer e sem consentimento.
- Skill que dispara sozinha uma ação com efeito externo (push, deploy, instalação,
  envio de formulário).
- Modelo de configuração com `bypassPermissions`.
- Código de terceiros copiado para dentro do repositório.

## Restrições

- O repositório do curso não tem licença. Nenhum texto dele entra aqui: as skills são
  escritas com outras palavras, o README credita o curso como inspiração e linka cada
  prompt original.
- `leandrosilvaferreira/claude-plugins-registry` (aia-harness) e
  `hamelsmu/claude-review-loop` também não têm licença. São apenas instalados da origem.
- Claude Code primeiro (CLI ≥ 2.1, comandos `claude plugin …`). Skills no formato aberto
  `SKILL.md`.
- READMEs e documentos em inglês e pt-BR. Skills em pt-BR.
- Commit e push são feitos pelo assistente só ao final, com tudo verificado, na branch
  `feat/entrega-1`. Nenhum commit leva `Co-Authored-By` nem outra marca de autoria do
  assistente (instrução do Caique).
- Licença do repositório: MIT (decisão do assistente).

## Abordagens consideradas

| | Abordagem | Troca |
| --- | --- | --- |
| **A (escolhida)** | Um marketplace com plugins separados: `harness-core` agora, `cerebro` depois | Atualiza com `/plugin update`, desinstala limpo, não edita o `settings.json` de ninguém. Mais arquivos de manifesto. |
| B | Só scripts que copiam skills e hooks para `~/.claude` e editam `settings.json` | Menos arquivos, mas sem atualização, sem Windows nativo, e editar configuração alheia quebra em silêncio. |
| C | Um plugin único com skills e hooks do Cérebro | Manifesto mínimo, mas quem quer as skills leva hooks que injetam tokens em toda sessão e exigem um vault. |

O Caique escolheu A, com o Cérebro numa segunda entrega.

## Estrutura

```
ai-harness-core/
├── .claude-plugin/marketplace.json      marketplace "ai-harness-core"
├── skills.sh.json                       aponta o CLI `skills` para plugins/harness-core/skills
├── install.sh                           ponto de entrada; delega ao script do plugin
├── plugins/harness-core/
│   ├── .claude-plugin/plugin.json       versão 0.1.0
│   ├── skills/<16 skills>/SKILL.md      (+ references/ quando couber)
│   ├── skills/setup/SKILL.md
│   ├── skills/commit-pt/SKILL.md
│   ├── profiles/*.txt                   fonte única dos perfis
│   ├── templates/                       CLAUDE.md e settings.json modelo
│   └── scripts/install.sh               implementação única do instalador
├── scripts/check.sh                     verificação do repositório
├── scripts/budgets.tsv                  tamanho de cada prompt original
├── docs/                                guia das skills e catálogo de ferramentas (en + pt-BR)
├── README.md / README.pt-BR.md
└── LICENSE
```

Perfis, modelos e instalador moram dentro do plugin porque, depois de instalado, o
Claude Code só enxerga a pasta do plugin; assim a skill `setup` e o `install.sh` leem os
mesmos arquivos.

## As 16 skills

Invocação: `/harness-core:<skill> <argumentos>`. O limite é o tamanho, em caracteres, do
bloco de prompt original.

| Skill | Prompt de origem | Limite | Modo |
| --- | --- | ---: | --- |
| `preparar-ambiente` | ambiente/preparar-ambiente-de-desenvolvimento | 16492 | executa |
| `criar-projeto` | desenvolvimento/criar-estrutura-do-projeto | 3095 | executa |
| `desenvolver` | desenvolvimento/prompt-principal-de-desenvolvimento | 2329 | executa |
| `aplicar-design-system` | design/aplicar-sistema-de-design | 4106 | executa |
| `revisar-interface` | design/revisar-interface-com-agent-browser | 4349 | só revisa |
| `publicar` | deploy/configurar-e-publicar-aplicacao | 10223 | executa |
| `corrigir-bug` | manutencao/investigar-e-corrigir-bug | 3105 | executa |
| `sanear-projeto` | manutencao/sanear-projeto | 3490 | executa |
| `revisar-arquitetura` | arquitetura/revisar-arquitetura | 3325 | só revisa |
| `proteger-fluxos` | testes/proteger-fluxos-principais | 3755 | executa |
| `revisar-seguranca` | seguranca/revisar-e-corrigir-seguranca | 4859 | executa |
| `corrigir-lentidao` | desempenho/investigar-e-corrigir-lentidao | 3667 | executa |
| `avaliar-evolucao` | planejamento/avaliar-evolucao-tecnica | 3813 | só revisa |
| `avaliar-jev` | planejamento/avaliar-adocao-do-jev | 9432 | só revisa |
| `buscar-creditos-ia` | dicas/buscar-creditos-de-ia | 5123 | executa |
| `candidatar-startup-qatar` | dicas/candidatar-startup-qatar | 9733 | executa |

### Regras de escrita

- **Texto próprio.** Mesmo objetivo e mesmo fluxo do original, outras palavras. Nenhuma
  sequência de 8 ou mais palavras igual ao original, fora nomes de ferramentas, comandos
  e identificadores de skills.
- **Custo.** `SKILL.md` inteiro (frontmatter incluso) mais todos os arquivos de
  `references/` da skill somam no máximo o limite da tabela. Detalhe raro (por sistema
  operacional, por provedor) vai para `references/` e só é lido quando necessário, de
  modo que o caminho comum custe menos que o original.
- **Custo ocioso zero.** As 16 skills levam `disable-model-invocation: true`: a descrição
  não ocupa contexto e a skill só roda quando a pessoa chama. É o mesmo modelo de uso do
  original (a pessoa escolhe o prompt) e impede que `desenvolver` ou `publicar` disparem
  sozinhas. Decisão do assistente.
- **Entrada.** Os campos entre colchetes do original viram argumentos da chamada. O corpo
  não usa o marcador `$ARGUMENTS`: o Claude Code anexa `ARGUMENTS: <valor>` ao final quando
  não há marcador, e assim o texto continua legível em agentes que não fazem a
  substituição. O que faltar é perguntado no alinhamento inicial, sem repetir o que já
  foi dito.
- **Autorização.** Vale a regra do original: chamar a skill e aprovar o alinhamento
  inicial autoriza a execução inteira, sem novas paradas. Lacuna coberta: quando a skill
  tem efeito fora da máquina (push, deploy, criação de conta, envio de inscrição, aceite
  de termos), o alinhamento inicial lista essas ações uma vez, de forma explícita, e é
  essa lista que a pessoa aprova. As proteções do original ficam: nada pago, nada com
  cartão, nenhum segredo pedido no chat, respeito aos termos dos sites.
  `buscar-creditos-ia` continua podendo rodar com a pessoa ausente depois dessa
  aprovação. "Disparar sozinha", na lista de falhas, significa o modelo acionar a skill
  sem a pessoa pedir; isso é o que `disable-model-invocation` impede.
- **Início.** Toda skill começa por `superpowers:brainstorming`. Se a skill não estiver
  disponível, o agente informa o impedimento e não simula o uso (regra do original).
- **Modo preservado.** Skill de revisão não implementa; proposta não autoriza migração
  nem instalação.
- **Lacunas.** Para cada skill o autor lê o original inteiro, lista o que ele não cobre e
  resolve dentro do limite. As diferenças ficam registradas no guia das skills, uma ou
  duas linhas por skill.
- **Forma.** Frontmatter com `name`, `description` (pt-BR, até 200 caracteres, diz quando
  usar), `argument-hint` e `disable-model-invocation`. Corpo: entrada, limites, etapas
  numeradas, entrega. Instruções no imperativo, sem explicar o que o modelo já sabe.

As orientações para humanos que no curso ficam fora do bloco ("como usar", "o que
adaptar", exemplos) vão para o guia das skills, não para o `SKILL.md`.

### `preparar-ambiente` e os perfis

O prompt do curso fixa uma lista de extensões dos agentes (RTK, Ponytail, Caveman,
Superpowers, Context7, Graphify). A skill mantém a base de máquina do original (editor,
Git, GitHub CLI, Node LTS e pnpm, ripgrep/fd/jq, Docker, Codex CLI, Claude Code, RTK) e,
para as extensões dos agentes, instala o perfil `core` deste toolkit em vez de uma lista
própria. Graphify não está no setup do Caique: fica citado como extra opcional, fora dos
perfis. Decisão do assistente.

Divisão de responsabilidades, para as duas peças contarem a mesma história:

- **Instalador e perfis são a fonte única** do que o toolkit instala nos agentes e dos
  pré-requisitos do próprio toolkit. A skill chama o instalador para essa parte.
- **A skill é o preparo completo da máquina**, um superconjunto: acrescenta editor,
  Docker, Node LTS, pnpm e utilitários, e ajusta as preferências dos agentes como o
  original (Ponytail `full`, Caveman em português), com backup antes de alterar
  configuração. O script nunca edita configuração; a skill pode, porque a pessoa aprovou
  isso no alinhamento.
- **Máquina sem nada começa pelo `install.sh`**, não pela skill: a skill só existe depois
  de o Claude Code e o plugin estarem instalados. O início rápido do README segue essa
  ordem: Claude Code → `install.sh` → `/harness-core:preparar-ambiente` para completar.

### Dependências externas de skills específicas

- `revisar-interface` usa o Agent Browser. Ele entra nos pré-requisitos recomendados do
  instalador. A skill aceita outra automação de navegador já disponível no agente e, sem
  nenhuma, informa o bloqueio; como no original, não instala nada durante a revisão.
- `criar-projeto` manda ler um roteiro em `soumatheusgomes/vibe-coding-toolkit` (licença
  MIT). A skill aponta para o arquivo fixado no commit `7ef68dd7b00d`, não para a `main`:
  uma skill pública não deve mandar agentes executarem instruções remotas que podem
  mudar. Atualizar o commit é uma mudança deliberada no repositório. Decisão do
  assistente.
- `candidatar-startup-qatar`: o original manda registrar a indicação do autor do curso no
  formulário. A skill não sugere indicação nenhuma; a pessoa informa a origem real
  (decisão do Caique). O guia das skills registra essa diferença.

### Skills de apoio

- `setup`: instala perfis de dentro do Claude Code, em qualquer sistema. Só por chamada
  da pessoa. Leva `metadata.internal: true`, para o CLI `skills` não oferecê-la a outros
  agentes, onde ela não funciona.
- `commit-pt`: a skill atual do Caique, sem alteração de comportamento. Continua
  acionável pelo modelo quando a pessoa pede um commit.

## Perfis

Um arquivo de texto por perfil em `plugins/harness-core/profiles/`, uma linha por item:

```
marketplace  leandro-plugins-registry  leandrosilvaferreira/claude-plugins-registry
plugin       aia-harness@leandro-plugins-registry
skill        vercel-labs/agent-skills  web-design-guidelines
```

Proposta de conteúdo, a partir do que está instalado na máquina do Caique (decisão do
assistente, ajustável):

| Perfil | Conteúdo |
| --- | --- |
| `core` (padrão) | harness-core, superpowers, aia-harness, caveman, ponytail, context7 |
| `review` | code-review, pr-review-toolkit, security-guidance, review-loop, commit-commands, feature-dev, hookify, claude-md-management, claude-code-setup, github |
| `codex` | codex (exige Codex CLI e conta OpenAI) |
| `memory` | claude-mem, obsidian |
| `frontend` | frontend-design, ui-ux-pro-max, gsap-skills; skills vercel-react-best-practices, web-design-guidelines, animate, improve-animations, threejs-* (10), holographic-ui, anatomy |
| `lsp-<linguagem>` | um perfil por linguagem: typescript, python, java, csharp, php |
| `extras` | marketing-skills; skills drawio-skill e find-skills |
| `all` | todos os anteriores |

Ficam fora: `orca-cli` e `orca-computer-use` (instaladas pelo app Orca), skills locais
sem origem pública e servidores MCP privados.

## Instalador

`install.sh` na raiz clona o repositório para uma pasta temporária quando executado via
`curl … | bash` e delega a `plugins/harness-core/scripts/install.sh`.

```
./install.sh                         menu interativo
./install.sh --check                 confere pré-requisitos e mostra o comando oficial do que falta
./install.sh --profile core,review   instala os perfis
./install.sh --with-prereqs          também instala os pré-requisitos ausentes
./install.sh --dry-run               imprime os comandos sem executar
./install.sh --yes                   não pergunta item a item
```

- Pré-requisitos: obrigatórios `git` e `claude`; recomendados `node`, `gh`, `uv`, `rtk`,
  `codex` e `agent-browser`. Sem `--with-prereqs` o script só confere e orienta. Com a flag, instala via
  Homebrew (macOS e Linux) ou apt (Debian/Ubuntu), confirmando item a item; em outro
  sistema, mostra o link oficial.
- Idempotente: marketplace ou plugin já presente é pulado, não é erro.
- Usa `claude plugin marketplace add`, `claude plugin install <plugin>@<marketplace>
  --scope user` e `npx skills add <repo> --skill <nome> -g`.
- Nunca edita `settings.json` nem `CLAUDE.md`. Ao final, lista o que instalou, o que
  pulou e o que falhou, e termina com código diferente de zero se algo falhou.

## Skill `setup`

Lê os mesmos `profiles/*.txt`. Em macOS, Linux e WSL roda o script; em Windows nativo
executa os comandos `claude plugin …` um a um. Pergunta quais perfis instalar e mostra a
lista antes de executar.

Se a pessoa quiser os modelos, a skill **mescla, nunca substitui**, no escopo de usuário
(`~/.claude/CLAUDE.md` e `~/.claude/settings.json`): faz backup, mostra o diff e só grava
após aprovação. No `settings.json` toca apenas em `permissions` (acrescenta itens à lista
de negação; define `defaultMode` só se estiver ausente) e nunca em `enabledPlugins`,
`hooks` ou `env`. No `CLAUDE.md` acrescenta uma seção delimitada, sem alterar o que já
existe. A parte de delegação ao Codex só é oferecida com o perfil `codex` instalado.

## Modelos

- `templates/CLAUDE.md`: versão genérica do `CLAUDE.md` global do Caique — papel do Claude
  (planejar, decidir, revisar), delegação de execução delimitada ao Codex, revisão do
  diff depois de cada entrega, o que não delegar. Sem caminhos nem nomes pessoais.
- `templates/settings.json`: `defaultMode: acceptEdits` e lista de negação (`git push
  --force`, `git reset --hard`, leitura de `.env`, `~/.ssh`). Sem `bypassPermissions`.

## READMEs e documentos

Par `X.md` (inglês) e `X.pt-BR.md` para cada um, com a mesma estrutura.

**README** — nesta ordem:
1. O que é e para quem.
2. Início rápido: três comandos dentro do Claude Code, ou uma linha no terminal.
3. **Desenvolvendo com as skills** (seção de destaque): diagrama do ciclo (preparar →
   criar → design → desenvolver → proteger e revisar → publicar → manter), tabela
   "estou nesta situação → use esta skill" e um exemplo de sessão do pedido ao commit.
4. O que é instalado: tabela de perfis com o papel de cada ferramenta.
5. Pré-requisitos.
6. Modelos opcionais.
7. Outros agentes (`npx skills add caiquealexandre/ai-harness-core`).
8. Atualizar e desinstalar.
9. Problemas comuns.
10. Créditos (curso e cada projeto de terceiros) e licença.

**Guia das skills** (`docs/skills`): uma seção por skill com quando usar, exemplo de
chamada, o que entrega, o que muda em relação ao prompt do curso e link para o original.

**Catálogo de ferramentas** (`docs/tools`): cada plugin e skill de terceiros com o que
faz, por que está no perfil, repositório e licença.

O README em inglês avisa que as skills respondem em português por padrão.

## Verificação

`scripts/check.sh` roda sem dependência além de bash, python3 e do CLI `claude`:

1. `claude plugin validate` no marketplace e no plugin.
2. Limite de caracteres de cada skill contra `scripts/budgets.tsv`.
3. Links relativos dos arquivos Markdown resolvem.
4. `install.sh --dry-run --profile all` interpreta todos os perfis sem erro.
5. `shellcheck` nos scripts, quando instalado.
6. Com `--originals <pasta>`: nenhuma sequência de 8 palavras igual ao prompt de origem.

Além disso, antes de declarar pronto: instalar o marketplace a partir da pasta local,
chamar uma skill e conferir com `claude plugin details harness-core` o custo projetado; e
`npx skills add <pasta local> --list` deve listar 17 skills (as 16 e `commit-pt`; `setup`
fica oculta).

"Pronto" não exige exercitar as 16 skills de ponta a ponta: várias dependem de deploy,
contas e formulários reais. A prova é estrutural (itens acima) mais uma skill chamada de
verdade.

## Outros agentes

Via `npx skills add`, Codex, Cursor e outros recebem as skills em melhor esforço, não com
as mesmas garantias do Claude Code:

- `disable-model-invocation` e `argument-hint` são ignorados; a descrição fica no
  contexto. Por isso cada descrição das skills com efeito externo termina com "use só
  quando a pessoa pedir explicitamente".
- Os argumentos chegam como texto da conversa, sem substituição.
- O README diz isso com clareza na seção de outros agentes.

## Deixado ao construtor

- Redação de cada skill e a divisão entre `SKILL.md` e `references/`.
- Layout interno dos scripts e das mensagens do instalador.
- Texto dos READMEs dentro da estrutura acima, e o diagrama do ciclo.
- Ordem e paralelismo do trabalho.

## Decisões do assistente, para o Caique conferir

1. Nome do plugin `harness-core`; skills em pt-BR sem acento no nome.
2. As 16 skills só rodam por chamada da pessoa (`disable-model-invocation: true`).
3. Limite conta `SKILL.md` + `references/` da skill.
4. Conteúdo de cada perfil e `core` como padrão.
5. Pré-requisitos instaláveis só via Homebrew e apt.
6. Licença MIT.
7. Sem CI nesta entrega.
8. Este documento fica em `docs/superpowers/specs/`, como exemplo do próprio fluxo.
9. `preparar-ambiente` instala o perfil `core` no lugar da lista de extensões do curso;
   Graphify vira extra opcional.
10. O remoto está vazio e os links de instalação do README apontam para `main`. No push
    final, `feat/entrega-1` e `main` sobem apontando para o mesmo commit, para o
    instalador funcionar logo após a publicação.
11. Chamar a skill e aprovar o alinhamento inicial autoriza a execução inteira, como no
    original; ações com efeito externo são listadas uma vez nesse alinhamento.
12. `criar-projeto` lê o roteiro do toolkit do autor fixado em um commit, não na `main`.
13. Agent Browser entra como pré-requisito recomendado, por causa de `revisar-interface`.
14. Modelos são mesclados com backup e diff, nunca substituídos; em `settings.json` só
    `permissions`.
15. Em outros agentes as garantias de custo e de acionamento são melhor esforço; `setup`
    fica oculta para eles.
