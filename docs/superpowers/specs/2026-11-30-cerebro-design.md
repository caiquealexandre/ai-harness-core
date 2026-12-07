# ai-harness-core — design da entrega 2: plugin `cerebro`

Data: 2026-11-30 · Status: aprovado pelo autor em 2026-11-30

## Intenção

Dar ao Claude Code uma memória de longo prazo que atravessa projetos, guardada num vault
Obsidian. Cada sessão começa sabendo o que já foi decidido e aprendido em qualquer
projeto, e termina registrando o que valeu a pena guardar. O modelo consulta e escreve no
vault por um servidor MCP, nunca por leitura direta de arquivo.

É a edição pública do sistema que o autor usa no dia a dia: o mesmo comportamento, sem
nada pessoal dentro, com o vault escolhido por quem instala. Serve a quem trabalha com o
Claude Code em vários projetos e quer que o aprendido em um apareça no outro, inclusive
quem ainda não tem vault nenhum.

Fica num plugin separado do `harness-core`, no mesmo marketplace, para que quem só quer as
skills não receba hooks que injetam contexto nem precise de um vault.

## Objetivos

1. Portar com fidelidade os quatro ganchos do sistema do autor e o mapa: início de sessão
   (orientação do projeto, índice, dailies pendentes, regeneração de índices), guarda do
   vault, lembrete por prompt e registrador de fim de sessão.
2. Receber o caminho do vault por opção de configuração do plugin. Nenhum caminho fixo.
3. Funcionar quando `node` e `uvx` não estão no PATH do processo do hook.
4. Declarar o servidor MCP no próprio plugin.
5. Entregar um esqueleto de vault (pastas PARA e modelos de nota) para quem começa do zero.
6. Nunca travar uma sessão, e avisar em uma linha sempre que estiver inerte.
7. Manter a injeção de início de sessão abaixo do limite do Claude Code e documentar o
   custo em tokens.
8. Criar o perfil `cerebro` no instalador e descrevê-lo nos READMEs e no catálogo.

## Fora desta entrega

- Migrar o setup pessoal do autor para o plugin. Ele segue separado.
- Windows nativo. No WSL funciona como em Linux.
- Outros agentes (Codex, Cursor). O plugin depende de hooks do Claude Code.
- Teto ajustável do índice e modo só-ponteiro (abordagens B e C, abaixo).
- Reprocessar registros de sessão que falharam. Ficam guardados e são avisados.
- Instalar o Obsidian, o `uv` ou o plugin Extended Graph pela pessoa.
- Traduzir a taxonomia de tags. Ela fica em pt-BR.
- Compilar dailies por subprocesso. Quem compila continua sendo o modelo, na sessão.

## O que faria isto falhar mesmo funcionando

- Caminho, nome de projeto ou dado pessoal do autor em qualquer arquivo do repositório,
  incluindo este documento, os testes e as fixtures.
- Um hook derrubar, bloquear ou atrasar de forma perceptível o início ou o fim de uma
  sessão.
- O plugin instalado e inerte sem dizer nada (vault não configurado, `node` ausente,
  servidor que não sobe).
- A injeção de início passar de 10.000 caracteres: o Claude Code manda o texto para um
  arquivo e o modelo só vê uma prévia de 2.000, o que apaga o índice.
- O registrador entrar em recursão, rodar em sessão trivial ou ter acesso a mais do que a
  única ferramenta de que precisa.
- `/cerebro:setup` ou um hook sobrescrever um arquivo que a pessoa escreveu no vault.
- O texto do protocolo descrever um formato que os hooks não produzem.
- Quem instala só o `harness-core` passar a pagar tokens do `cerebro`.

## Restrições

Comportamentos do Claude Code conferidos na versão 2.1.332, na documentação e com um
plugin de sondagem numa configuração isolada:

- `userConfig` no `plugin.json` aceita `type` (`string`, `number`, `boolean`, `directory`,
  `file`), `title`, `description`, `required`, `default`. Os valores vão para
  `pluginConfigs` no `settings.json` do usuário.
- `claude plugin install` sem `--config` instala mesmo com opção obrigatória em branco, sai
  com código 0 e avisa quantas opções faltam. `--config chave=valor` e
  `claude plugin configure <id> --values-stdin` gravam sem interação. O `--values-stdin`
  exige um objeto JSON em que todo valor é texto, inclusive booleanos.
- O valor de uma opção `directory` não é validado nem expandido: `~/pasta` é gravado como
  `~/pasta`, exista ou não.
- O processo de um hook recebe `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`,
  `CLAUDE_PROJECT_DIR`, `CLAUDE_CODE_EXECPATH` (caminho do binário do `claude`) e uma
  variável `CLAUDE_PLUGIN_OPTION_<CHAVE>` por opção preenchida. A entrada padrão traz
  `session_id`, `transcript_path`, `cwd`, `hook_event_name` e, conforme o evento, `source`
  ou `reason`.
- O processo do servidor MCP não recebe `CLAUDE_PLUGIN_OPTION_*`. Recebe o que o
  `.mcp.json` declarar em `env`, onde `${user_config.CHAVE}` e `${CLAUDE_PLUGIN_ROOT}` são
  substituídos. Enquanto a opção obrigatória está em branco, o servidor do plugin não é
  iniciado.
- Hooks e servidor MCP do plugin rodam mesmo numa configuração sem login. Isso permite
  verificar a instalação num `CLAUDE_CONFIG_DIR` temporário sem gastar modelo.
- `${user_config.CHAVE}` não é aceito em `command` de hook em forma shell.
  `${CLAUDE_PLUGIN_ROOT}` é.
- Saída de hook: `systemMessage` é um aviso mostrado à pessoa e não entra no contexto do
  modelo. `hookSpecificOutput.additionalContext` entra no contexto e tem o limite de
  10.000 caracteres descrito acima.
- As ferramentas de um servidor de plugin aparecem como
  `mcp__plugin_<plugin>_<servidor>__<ferramenta>`.
- Plugin não distribui regras nem `CLAUDE.md`. Instrução lida sob demanda é skill.
- `claude -p` aceita `--model`, `--tools ""`, `--mcp-config`, `--strict-mcp-config`,
  `--allowedTools`, `--disallowedTools`, `--permission-prompts none`, `--setting-sources`,
  `--max-turns`, `--no-session-persistence` e `--output-format stream-json`.

Demais restrições:

- Lançador em `sh` POSIX. Hooks em Node 18 ou mais novo, em módulos ES, sem dependência
  npm. Testes com `node --test`.
- Servidor MCP: `Swapo-Finance/obsidian-mcp`, público, licença MIT, fixado no commit
  `e0be6a9c4e7eca658a66a4d7303fd67e52782a7e`, iniciado por `uvx`. Exige o `uv` instalado.
  Sem um caminho de vault válido ele encerra ao iniciar.
- O material de origem (seis arquivos de hook, um executor e uma regra em Markdown) está
  na máquina do autor, fora do repositório. O construtor trabalha com acesso a ele e porta
  o comportamento, sem trazer caminho, nome ou dado pessoal.
- Convenções do repositório: documentos em inglês com par pt-BR, `scripts/check.sh`
  terminando em "TUDO OK", commit e push só quando o autor pedir, sem coautoria do
  assistente.

## Abordagens consideradas

### Escopo

| Abordagem | O que entra | Resultado |
|---|---|---|
| Edição enxuta | Início, guarda, lembrete, protocolo, esqueleto e MCP. Sem registrador e sem mapa. | Descartada pelo autor. |
| **Edição completa** | Tudo da enxuta, mais o registrador de fim de sessão e o mapa. | **Escolhida pelo autor.** Sem registro automático o vault não enche sozinho, e o mapa é como ele enxerga o conjunto. |

### Índice injetado a cada sessão

| Abordagem | Como funciona | Custo | Resultado |
|---|---|---|---|
| **A, port fiel** | Índice de títulos até 6.500 caracteres em toda sessão, com os domínios do projeto atual primeiro e o resto resumido em uma linha. | Cerca de 1.600 a 2.500 tokens por sessão num vault maduro. | **Escolhida pelo autor.** É o comportamento em uso e o que torna a descoberta automática. |
| B, teto ajustável | O mesmo código, com uma opção para o teto (padrão menor, zero vira só ponteiro). | De quase zero ao custo de A. | Descartada: uma opção a mais para um valor que o autor quer fixo. |
| C, só ponteiro | Três linhas apontando para a nota de índice; o modelo lê quando achar que precisa. | Quase zero. | Descartada: a descoberta deixa de ser automática. |

### Como o registrador chama o modelo

| Abordagem | Como funciona | Resultado |
|---|---|---|
| SDK de agentes, como no original | O executor importa o pacote npm do SDK e chama `query()`. | Descartada: plugin não roda `npm install`, e o pacote teria de ser baixado para a pasta de dados na primeira sessão. |
| **`claude -p`** | O executor chama o binário do `claude` já instalado, com as mesmas restrições do original, e lê a saída em `stream-json`. | **Escolha do assistente.** Mesmo motor, mesmo resultado, nenhuma dependência. |
| Texto puro e escrita direta | O modelo devolve só o texto e o executor grava o arquivo da daily. | Descartada: reimplementaria a criação de daily que o servidor MCP já faz, com risco de divergir do modelo de nota. |

## Estrutura

```
.claude-plugin/marketplace.json        ganha a entrada do plugin cerebro
plugins/harness-core/profiles/cerebro.txt
plugins/cerebro/
  .claude-plugin/plugin.json           manifesto com userConfig
  .mcp.json                            servidor obsidian
  hooks/hooks.json                     quatro eventos, todos pelo lançador
  hooks/run.sh                         lançador: acha node e uvx, executa
  hooks/*.mjs                          início, mapa, guarda, lembrete, registrador
                                       (portões e executor) e o que eles compartilham
  skills/protocolo/                    SKILL.md e references/ com o compile
  skills/setup/SKILL.md
  scripts/setup.mjs                    cria o esqueleto e confere pré-requisitos
  vault/                               esqueleto: templates/*.md e .obsidian/graph.json
  tests/                               node --test e um teste do lançador em sh
  README.md, README.pt-BR.md
```

A divisão exata dos arquivos `.mjs` fica com o construtor. O que é fixo: uma única função
resolve o caminho do vault, uma única calcula o slug do projeto e uma única lista as
pastas PARA, e todos os hooks usam essas três.

## Configuração

Duas opções em `userConfig`:

| Chave | Tipo | Padrão | Para quê |
|---|---|---|---|
| `vault_path` | `directory`, obrigatória | sem padrão | Pasta do vault. |
| `session_log` | `boolean` | `true` | Liga o registrador de fim de sessão. Desligar zera a chamada de modelo em segundo plano. |

Os hooks leem `CLAUDE_PLUGIN_OPTION_VAULT_PATH`, expandem `~` no início e resolvem o
caminho real antes de comparar. O servidor MCP recebe o mesmo valor por
`${user_config.vault_path}`, e quem expande o `~` para ele é o lançador.

## Lançador

`hooks/run.sh <modo>`, em `sh` POSIX, é o único ponto de entrada de hooks, servidor MCP e
setup. Modos: `start`, `guard`, `orient`, `session-end`, `mcp`, `setup`.

- Acrescenta ao fim do PATH os lugares comuns de instalação, para que o que já está no
  PATH continue valendo: a versão mais alta em `~/.nvm/versions/node`, `~/.volta/bin`, o
  alias padrão do fnm, os shims do asdf e do mise, `/opt/homebrew/bin`, `/usr/local/bin`,
  `~/.local/bin` e `~/.cargo/bin`.
- Nos modos de hook, repassa a entrada padrão para o script Node e sempre sai com código 0.
- Sem `node`: no modo `start` imprime um `systemMessage` de uma linha dizendo que o plugin
  está desligado e como resolver; nos outros modos sai em silêncio. A guarda fica aberta,
  e o aviso do início diz isso.
- No modo `mcp`: expande `~`, confere que a pasta existe e troca o processo por
  `uvx --from git+https://github.com/Swapo-Finance/obsidian-mcp@<commit> obsidian-mcp`.
  Sem `uvx` ou sem a pasta, escreve o motivo no erro padrão e sai com código 1. O Claude
  Code mostra o servidor como falho e a sessão segue.

Cada hook em `hooks.json` declara um `timeout` curto, para que um travamento não segure a
sessão pelos 600 segundos do padrão.

## Servidor MCP

`.mcp.json` declara um servidor chamado `obsidian`, com `command` `sh` e o lançador em
modo `mcp`. O `env` leva `OBSIDIAN_VAULT_PATH` e as mesmas variáveis que o autor usa:

- `OBSIDIAN_FOLDER_TEMPLATES`: `01-projects`, `02-areas`, `03-knowledge`, `04-resources` e
  `daily`, cada pasta com o seu modelo em `templates/`.
- `OBSIDIAN_SLUG_STYLE=kebab`, `OBSIDIAN_TAG_STYLE=kebab`,
  `OBSIDIAN_WIKILINK_POLICY=strict`, `OBSIDIAN_DAILY_DIR=daily`,
  `OBSIDIAN_REQUIRE_FRONTMATTER=true`, `OBSIDIAN_SEARCH_RESULT_MODE=auto`.

O `.mcp.json` é a única fonte dessa configuração. O registrador lê o mesmo arquivo para
montar o servidor da sua subsessão.

Textos injetados, protocolo e mensagens citam as ferramentas pelo nome curto
(`search_notes_tool`, `read_note_tool`) e dizem que são do servidor `obsidian` do plugin.
O prefixo completo muda conforme o escopo em que o servidor está registrado.

## Início de sessão

Roda em todo `SessionStart`, sem matcher, como no original. Isso inclui `resume`, que
injeta o contexto de novo.

O hook só trabalha num vault pronto: a pasta existe e tem as seis pastas do esqueleto
(`01-projects`, `02-areas`, `03-knowledge`, `04-resources`, `daily`, `templates`). Se
alguma falta, ele avisa, não injeta nada e não grava nada. Quem cria pasta é o setup.

Injeta no contexto do modelo, nesta ordem:

1. **Orientação do projeto atual.** Se existe `01-projects/<slug>.md`: a `description` da
   nota (até 400 caracteres) e a seção `## Next steps` (até 1.200). Se não existe e a
   pasta atual é a raiz de um repositório git: o pedido para criar a nota do projeto ao
   fim da primeira entrega.
2. **Índice.** Títulos das notas de `03-knowledge/` agrupados por domínio (tag `stack/…`),
   com os domínios do projeto atual primeiro, até 6.500 caracteres. O que não cabe vira
   uma linha "+N notas em domínios menos relacionados", com o caminho da nota de índice.
3. **Dailies pendentes de compilação.** Dailies anteriores a hoje, com alguma sessão
   registrada e sem `compiled: true`. O texto pede o compile antes da tarefa do usuário,
   como no original, e manda desistir sem insistir se a pessoa preferir deixar para depois.
   Aponta para a skill `cerebro:protocolo`.
4. **Uma linha** com o que foi regenerado, quando algo foi.

Trava de tamanho: o texto inteiro não passa de 9.500 caracteres. Se passar, o índice é
encurtado até caber. Orientação e dailies pendentes nunca são cortadas.

Depois de montar o texto, regenera sem modelo, gravando só o que mudou:

- `04-resources/indice.md`, os quatro MOCs (`moc-decisoes`, `moc-armadilhas`,
  `moc-padroes`, `moc-stack`) e as três notas de área em `02-areas/`.
- O wikilink da linha `Projeto:` nas dailies dos últimos sete dias.
- A paleta de cores de `.obsidian/graph.json`, quando o arquivo existe e está sem grupos.
- O mapa (seção própria, abaixo).

As oito notas geradas levam `generated: true` no frontmatter, como no original. O hook só
regrava uma delas quando o arquivo não existe ou já tem essa marca. Se encontra uma nota
com o mesmo nome e sem a marca, deixa como está e avisa em uma linha. O canvas do mapa
tem nome próprio do plugin e é sempre regravado.

Avisos à pessoa, em `systemMessage`, uma linha cada, sem gastar contexto do modelo:

| Situação | O que o hook faz |
|---|---|
| `vault_path` em branco | Avisa e manda rodar `/plugin configure cerebro@ai-harness-core`. Não injeta nada. |
| Pasta do vault não existe | Avisa com o caminho e aponta `/cerebro:setup`. Não injeta nada. |
| Falta alguma das seis pastas | Avisa e aponta `/cerebro:setup`. Não injeta nem grava nada. |
| Nota com nome de gerada e sem a marca | Avisa qual é e não toca nela. |
| `uvx` não encontrado | Avisa que o servidor `obsidian` não vai subir e manda instalar o `uv`. |
| Há registros de sessão que falharam | Avisa quantos e em que pasta estão. |

Qualquer exceção é engolida e o hook sai com código 0.

## Guarda do vault

`PreToolUse` com o matcher do original:
`Read|Grep|Glob|Write|Edit|MultiEdit|NotebookEdit|Bash|PowerShell`.

- Nega acesso direto a qualquer caminho dentro do vault, com uma mensagem que explica o
  motivo, lista as ferramentas do servidor `obsidian` e sugere `/mcp` para reconectar se
  elas não estiverem disponíveis.
- Exceções mantidas: a pasta `.obsidian/`, leitura em `daily/`, e comandos git seguros
  (`add`, `status`, `diff`, `commit`, `push`, `log`) sem caracteres perigosos.
- Exceção nova: o comando de setup do próprio plugin, reconhecido pelo prefixo exato e sem
  caracteres perigosos. Sem ela, a guarda bloquearia o `/cerebro:setup`.
- Lacuna fechada: em comandos Bash, o original só reconhece o caminho absoluto do vault.
  O plugin reconhece também as formas com `~` e com `$HOME`.
- Falha aberta: entrada inválida, vault não configurado ou qualquer exceção liberam a
  ferramenta.

A guarda orienta o modelo. Não é barreira de segurança contra um comando escrito para
contorná-la.

## Lembrete por prompt

`UserPromptSubmit`, em todo prompt: cerca de 80 tokens lembrando de buscar no vault antes
de projetar, implementar ou responder algo que dependa de decisão, preferência, tentativa
ou armadilha anterior, e de acessar o vault só pelo servidor. Não roda se o vault não está
utilizável ou se a sessão é a subsessão do registrador.

## Registrador de fim de sessão

`SessionEnd` em duas partes, como no original: um portão barato que decide se vale
registrar, e um executor destacado que faz o trabalho depois que o hook já saiu.

Portões, em ordem. Qualquer falha encerra sem registrar:

1. É a subsessão do próprio registrador (`CEREBRO_SUBSESSION` no ambiente).
2. `session_log` está desligado.
3. Entrada inválida, ou o arquivo de transcrição não existe.
4. O vault não é uma pasta.
5. A transcrição tem menos de 4 turnos substantivos (mensagem de usuário ou resposta do
   assistente com texto).
6. A mesma sessão já foi registrada nos últimos 60 segundos.

O executor:

1. Monta um resumo com os últimos 30 turnos substantivos, só texto, limitado a 60.000
   caracteres, cortando do começo.
2. Chama `claude -p` com o modelo `sonnet`, usando o binário de `CLAUDE_CODE_EXECPATH` ou,
   na falta, o `claude` do PATH. Restrições da subsessão: nenhuma ferramenta embutida, só o
   servidor `obsidian` lido do `.mcp.json` do plugin, só a ferramenta
   `add_daily_note_tool` permitida, exclusão, movimentação, renomeação e atualização de
   nota negadas, qualquer pedido de permissão recusado automaticamente, nenhuma fonte de
   configuração carregada, sem persistência de sessão, no máximo 6 turnos e 5 minutos de
   relógio.
3. Usa o prompt do original: registrar só o que vale (decisão, falha com causa, armadilha,
   preferência, pendência), responder `SKIP` caso contrário, e chamar a ferramenta
   exatamente uma vez com uma entrada `## Session — HH:MM — [projeto] assunto`, a linha
   `Projeto: <nome> #projeto/<slug>` e as subseções `Context`, `What I did`, `Decisions`,
   `Problems`, `Consequences`, `Preferences`, `Stack`, `Ideas` e `Takeaway`, omitindo as
   vazias.
4. Decide o resultado por evidência: houve chamada da ferramenta, o retorno não foi erro e
   o arquivo da daily mudou no disco.
5. Grava uma linha de resultado em `${CLAUDE_PLUGIN_DATA}/log/<slug>/`. Quando o resultado
   não é "gravou" nem "pulou", guarda o resumo e o motivo na subpasta `pending/`, que o
   início de sessão seguinte avisa.

A recursão tem duas travas, como no original: a subsessão não carrega configuração do
usuário (logo, nenhum plugin nem hook), e todo hook do plugin sai na primeira linha quando
`CEREBRO_SUBSESSION` está definida.

## Mapa

A cada início de sessão o plugin redesenha `cerebro-mapa-sinaptico.canvas` na raiz do
vault: o vault como um cérebro em corte sagital, uma célula por nota, uma aresta por
wikilink real, cada região com tamanho proporcional ao número de notas. O desenho é
determinístico, e o arquivo só é regravado quando muda.

| Região | O que guarda |
|---|---|
| Lobo frontal | Notas com tag `decisao` ou `preferencia` |
| Lobo parietal | `padrao`, `workflow` |
| Lobo occipital | As demais notas de conhecimento (stack) |
| Cerebelo | `armadilha`, `ambiente`, `gotcha` |
| Lobo temporal | `01-projects/` |
| Corpo caloso | `04-resources/` e `02-areas/` |
| Hipocampo | `daily/` |
| Tronco cerebral | `templates/` |

Se o plugin Extended Graph do Obsidian está instalado no vault, o mesmo desenho vai para
um estado chamado "Cérebro" no arquivo de dados dele, com cada nota fixada na sua posição.
Sem o Extended Graph, essa parte não faz nada.

## Skills

**`cerebro:protocolo`**, acionável pelo modelo. É a regra do autor em forma de skill:
acesso só pelo servidor, ligação de toda nota ao projeto, formato das entradas de daily (a
manual e a automática), regras de nota atômica, taxonomia de tags, quando buscar,
armadilhas das ferramentas de escrita. O protocolo de compile fica em `references/`, lido
só quando há daily pendente. O corpo cita os títulos de subseção exatamente como o
registrador escreve.

**`/cerebro:setup`**, só invocável pela pessoa. Roda o script de setup pelo lançador e
relata o resultado: cria a pasta do vault se não existir, as seis pastas (`01-projects`,
`02-areas`, `03-knowledge`, `04-resources`, `daily`, `templates`), os cinco modelos de nota
e o `.obsidian/graph.json` com a paleta. Nunca sobrescreve o que já existe. Confere `node`,
`uvx` e a configuração do plugin, e diz o que falta. No fim, pede para reiniciar a sessão
se o servidor ainda não estava no ar.

## Esqueleto do vault

`plugins/cerebro/vault/` guarda o que o setup copia:

- `templates/project.md`, `area.md`, `knowledge.md`, `resource.md`, `daily.md`, com os
  mesmos títulos de seção dos modelos do autor, em inglês. Eles já foram lidos do vault
  do autor pelo servidor MCP e não têm nada pessoal. O hook de início lê `## Next steps`
  e o campo `compiled` da daily.

  | Modelo | Frontmatter | Seções |
  |---|---|---|
  | `project.md` | `name`, `description`, `type: project`, `tags`, `date` | `Objective`, `Status`, `Decisions`, `Architecture`, `Next steps`, `Related` |
  | `knowledge.md` | os mesmos, com `type: knowledge` | `Concept`, `Application`, `Insights`, `Related` |
  | `area.md` | os mesmos, com `type: area` | `Overview`, `Objectives & OKRs`, `Key Metrics (KPIs)`, `Ongoing Initiatives`, `Stakeholders`, `Risks & Dependencies`, `Decision History`, `Related` |
  | `resource.md` | os mesmos, com `type: resource` | `Type`, `Source`, `Summary`, `Key Points`, `Application`, `Related` |
  | `daily.md` | `name`, `description`, `type: daily`, `tags: [daily]`, `date`, `compiled: false` | nenhuma |
- `.obsidian/graph.json` com os grupos de cor por tag e por pasta. O mesmo arquivo é a
  fonte da paleta que o hook de início restaura.

## Custo em tokens

| Onde | Quando | Custo aproximado |
|---|---|---|
| Orientação do projeto | Início de sessão, se há nota do projeto | Até 450 tokens |
| Índice | Início de sessão | 1.600 a 2.500 tokens num vault maduro; quase nada num vault novo |
| Aviso de dailies pendentes | Início de sessão, se houver | Cerca de 200 tokens |
| Lembrete | Todo prompt | Cerca de 80 tokens |
| Descrição da skill de protocolo | Sempre | Cerca de 60 tokens |
| Definições das ferramentas do servidor | Conforme o carregamento de ferramentas do Claude Code | Fora do controle do plugin |
| Registrador | Fim de sessão com 4 turnos ou mais | Uma chamada ao `sonnet` em segundo plano, com até 60.000 caracteres de entrada |

Os limites são o teto de 6.500 caracteres do índice, a trava de 9.500 na injeção inteira e
a opção `session_log`. O README mostra essa tabela.

## Privacidade e segurança

- O registrador envia um resumo dos últimos turnos da sessão ao modelo pela conta do
  Claude Code da própria pessoa, a mesma que a sessão já usou. Nada mais sai da máquina.
- Registros com falha ficam em `${CLAUDE_PLUGIN_DATA}` e contêm texto da conversa. O
  README diz onde ficam e como apagar.
- O código do servidor MCP é baixado do GitHub pelo `uvx`, fixado por commit.
- O plugin grava no vault: a nota de índice, os MOCs, as notas de área, o canvas, o
  wikilink das dailies recentes, a paleta do grafo quando vazia e o estado do Extended
  Graph quando instalado. O README lista esses arquivos e recomenda um vault dedicado.

## Diferenças em relação ao original

O autor pediu um port fiel. Estas são todas as diferenças de comportamento:

| Original | Plugin | Motivo |
|---|---|---|
| Caminho do vault fixo no código | Opção `vault_path` | Nada pessoal no repositório. |
| Regra em arquivo na pasta do usuário | Skill `cerebro:protocolo` | Plugin não distribui regras. |
| Registrador pelo SDK, com permissões ignoradas | `claude -p`, com pedidos de permissão recusados | Sem dependência npm e com menos privilégio. |
| Registrador lê o servidor da configuração do usuário | Lê o `.mcp.json` do plugin | Uma fonte só. |
| Logs na pasta de hooks do usuário | `${CLAUDE_PLUGIN_DATA}` | Sobrevive a atualização do plugin. |
| Falhas do registrador ficam guardadas em silêncio | Aviso de uma linha no início seguinte | Peça inerte tem de avisar. |
| Resumo sem limite de tamanho | 60.000 caracteres | Custo previsível. |
| Executor sem limite de tempo | 5 minutos | Não deixar processo pendurado. |
| Hooks saem em silêncio quando algo falta | Aviso de uma linha à pessoa | Mesmo motivo. |
| Injeção sem trava total | Trava de 9.500 caracteres | Limite de 10.000 do Claude Code. |
| Regrava sempre as notas geradas | Só regrava nota com `generated: true` | Não apagar nota da pessoa num vault que já existia. |
| Trabalha com pasta faltando | Exige as seis pastas; sem elas só avisa | Quem cria pasta é o setup. |
| Guarda só reconhece caminho absoluto em Bash | Reconhece também `~` e `$HOME` | Lacuna. |
| Início usa o nome da pasta como slug; registrador usa kebab-case | Kebab-case nos dois | Uma pasta com maiúsculas deixava de achar a nota do projeto. |
| Hook global cede a vez a uma cópia do projeto | Sem essa verificação | Só existe um hook. |
| Descrição de uma nota de área cita o autor | Texto genérico | Nada pessoal. |
| Estado do Extended Graph com filtro de pastas pessoais | Sem filtro próprio; mantém o da pessoa | Nada pessoal. |
| O estado "Cérebro" vira o inicial a cada regravação | Só quando o estado é criado | Não desfazer a escolha da pessoa a cada sessão. |
| Variável de anti-recursão genérica | `CEREBRO_SUBSESSION` | Nome próprio do plugin. |
| O modelo preenche a hora da entrada | O executor escreve a hora local no modelo da entrada | A subsessão não tem relógio: na prova de ponta a ponta o modelo escreveu 12:00. |
| A linha da entrada leva o nome da pasta: `Projeto: <nome>` | Leva o slug: `Projeto: <slug>` | O reparo de wikilink embrulha a primeira palavra; com um nome de pasta com espaço o link saía quebrado. |
| O registrador roda se o vault é uma pasta | Exige o vault pronto, com as seis pastas | Mesmo motivo do início de sessão: não gravar num vault que a pessoa não preparou. |
| Reparo de daily liga a qualquer nome, e a expressão atravessa a linha | Só liga a projeto que tem nota, e só na própria linha | Não criar link quebrado nem mexer na linha seguinte de uma nota da pessoa. |
| Comando local (`/model`, `/mcp`) conta como turno | Entrada de comando local e de sistema não conta | Uma sessão só de comandos é trivial e não deve chamar o modelo. |
| Resumos com falha legíveis por outros usuários | `0600`, em pasta `0700` | É texto da conversa. |
| A guarda nega pasta vizinha com o mesmo prefixo em comando | Exige o caminho inteiro | Com caminho configurável, `~/vault` e `~/vault-app` passam a ser comuns. |
| Lista todas as dailies pendentes | Lista até 30 e conta o resto | Um ano de pendências estouraria a trava de tamanho. |
| `auto-enabled` do Extended Graph religado a cada regravação | Só quando o estado é criado | Mesma regra do estado inicial. |
| Vault sem nenhuma nota gera um canvas com coordenadas nulas | Não gera canvas | O arquivo aparece com a primeira nota. |
| Início calcula o slug pela pasta de trabalho | Usa `CLAUDE_PROJECT_DIR` antes da pasta de trabalho | Mesmo projeto no início e no registro. |
| Notas geradas e canvas gravados direto | Gravados por arquivo temporário e troca de nome | Duas sessões iniciando juntas liam o arquivo pela metade. |
| "Hoje" calculado em UTC | Data local | O servidor nomeia a daily pela data local. Em UTC, a daily do próprio dia aparecia como pendente à noite em fusos a oeste. |

## Perfil, marketplace e documentos

- `.claude-plugin/marketplace.json`: segunda entrada, `cerebro`, com
  `source: "./plugins/cerebro"`.
- `plugins/harness-core/profiles/cerebro.txt`: a linha do marketplace e
  `plugin cerebro@ai-harness-core`. O instalador não muda: ele instala o plugin sem
  configurar, e o aviso do início de sessão leva a pessoa ao `/plugin configure`.
  `--profile all` passa a incluir o perfil.
- `plugin.json` do `cerebro` na versão 0.1.0, licença MIT. O `harness-core` sobe uma
  versão de correção por ganhar um perfil.
- `README.md` e `README.pt-BR.md` da raiz: o perfil novo na tabela de perfis e um parágrafo
  sobre o que o plugin faz e o que exige.
- `docs/tools.md` e `docs/tools.pt-BR.md`: seção do perfil `cerebro`, pré-requisitos (`uv`,
  Node 18, Obsidian e Extended Graph como opcionais) e remoção da linha que o anunciava
  como planejado.
- README do plugin em inglês e pt-BR: instalação, configuração, o que cada hook faz, a
  tabela de custo, a lista do que é gravado no vault, privacidade do registrador, como
  desligar e solução de problemas.

## Verificação

Testes, todos sobre um vault criado em pasta temporária:

- **Início:** sem vault e com pasta inexistente (aviso, código 0, nada injetado); índice
  dentro do teto; injeção total dentro da trava com um vault grande; aviso de daily
  pendente; regeneração idempotente (a segunda execução não grava nada); pasta do
  esqueleto faltando (aviso, nada injetado, nada gravado); nota com nome de gerada e sem
  a marca (intacta, com aviso).
- **Guarda:** nega caminho absoluto, com `~` e com `$HOME`; libera fora do vault,
  `.obsidian/`, leitura de `daily/`, git seguro e o comando de setup; falha aberta com
  entrada inválida.
- **Lembrete:** emite com vault válido; silencia sem vault e na subsessão.
- **Portões do registrador:** opção desligada, menos de 4 turnos, repetição em 60 segundos,
  subsessão.
- **Executor:** com um `claude` falso que emite `stream-json` gravado, os resultados
  "gravou", "pulou" e "terminou sem gravar", este último deixando um arquivo em `pending/`.
- **Mapa:** mesmo vault gera o mesmo arquivo; nenhuma célula sem nota; pins só quando a
  pasta do Extended Graph existe.
- **Lançador:** acha o `node` fora do PATH numa instalação falsa do nvm; sem `node`, emite
  o aviso e sai com código 0.
- **Setup:** cria o esqueleto num diretório vazio e não toca em arquivo existente.
- **Protocolo:** os títulos de subseção que o registrador escreve aparecem no texto da
  skill.

`scripts/check.sh` passa a rodar `claude plugin validate plugins/cerebro`, os testes do
plugin, o `shellcheck` do lançador e uma varredura de dado pessoal por padrões genéricos
(caminho absoluto de pasta de usuário, endereço de e-mail) em `plugins/cerebro/` e
`docs/`. Termos específicos do autor não podem constar no repositório nem como padrão de
busca, então o construtor faz essa conferência à mão, uma vez, no fim.

Instalação isolada, feita à mão e registrada no relato final: num `CLAUDE_CONFIG_DIR`
temporário, adicionar o marketplace pelo caminho do repositório, instalar
`cerebro@ai-harness-core` com `--config vault_path=<vault de teste>`, conferir que
`claude plugin list --json` mostra o plugin habilitado, com o servidor `obsidian` e sem
erros, e rodar uma sessão `claude -p` para ver os hooks de início e de fim executarem e o
servidor MCP iniciar. Essa sessão não precisa de login.

Uma execução real do registrador, com o `claude` e a conta do autor sobre o vault de
teste, custa uma chamada ao `sonnet` e fecha a prova de ponta a ponta.

## Deixado ao construtor

- Divisão dos arquivos `.mjs` e nomes internos.
- Valores de `timeout` de cada hook.
- Texto exato dos avisos, das mensagens da guarda e dos READMEs.
- Se o lembrete por prompt roda em Node ou direto no `sh`.
- Formato dos arquivos de estado e de log dentro de `${CLAUDE_PLUGIN_DATA}`.
- Ajustes em `tests/install_test.sh` e em `prereqs.tsv` que o perfil novo exigir.
- Os espaços reservados dos modelos de nota, conferidos contra o servidor MCP no commit
  fixado.

## Decisões do assistente, para o autor conferir

1. **`claude -p` no lugar do SDK** no registrador, com permissão recusada em vez de
   ignorada.
2. **Duas opções só:** `vault_path` e `session_log`. O lembrete por prompt fica sempre
   ligado, como no original.
3. **Dailies pendentes continuam pedindo o compile antes da tarefa**, como no original.
   A proposta anterior de adiar para o fim da tarefa foi retirada.
4. **Sem matcher no início de sessão**, como no original: o contexto é injetado de novo em
   `resume`.
5. **Reparo de wikilink das dailies e restauração das cores do grafo entram**, por serem
   parte do port fiel.
6. **O lançador também inicia o servidor MCP**, para que `uvx` fora do PATH e `~` no
   caminho não derrubem o servidor.
7. **Servidor MCP apontado para `Swapo-Finance/obsidian-mcp`** no commit em uso. O nome
   dessa organização passa a constar no lançador (`hooks/run.sh`) e na documentação.
8. **Trava de 9.500 caracteres** na injeção inteira, cortando só o índice.
9. **Limites novos no registrador:** 60.000 caracteres de resumo e 5 minutos de execução.
10. **Aviso de registros com falha** no início de sessão, sem reprocessar.
11. **O estado "Cérebro" do Extended Graph só vira o inicial na criação**, e o filtro de
    busca do estado é o que a pessoa tiver.
12. **Slug em kebab-case** no início de sessão, igual ao do registrador.
13. **`--profile all` inclui o `cerebro`**, e quem não configurar o vault vê um aviso de
    uma linha a cada sessão até configurar ou desativar o plugin.
14. **Uma chamada real ao `sonnet`** na verificação final, na conta do autor.
15. **O hook não regrava nota sem `generated: true`.** Protege quem aponta o plugin para
    um vault que já existia.
16. **Sem as seis pastas o hook só avisa.** Não injeta nem grava até a pessoa rodar o
    `/cerebro:setup`.
17. **Diferenças acrescentadas depois da aprovação**, na escrita do plano, na
    implementação e na correção dos achados da revisão independente. Estão todas na
    tabela acima, de "O modelo preenche a hora da entrada" em diante.
