# cerebro

[English](README.md) · **Português**

Um segundo cérebro para o Claude Code, guardado num vault Obsidian. Um vault só para todos
os seus projetos: cada sessão começa sabendo o que você já decidiu e aprendeu em qualquer
um deles, e termina registrando o que vale guardar. O modelo lê e escreve no vault por um
servidor MCP, nunca mexendo direto nos arquivos.

Faz parte do [ai-harness-core](../../README.pt-BR.md). Os textos injetados, as skills e as
tags do vault estão em português.

## O que você precisa

| Programa | Para quê |
| --- | --- |
| Claude Code 2.1.332 ou mais novo | Plugins com opções. É a versão em que foi testado; uma mais antiga pode não ter opções de que o registro da sessão precisa |
| Node.js 18 ou mais novo | Os hooks |
| [uv](https://docs.astral.sh/uv/getting-started/installation/) | O `uvx` roda o servidor MCP |
| Obsidian (opcional) | Para navegar no vault. O plugin só precisa da pasta |

macOS e Linux. No Windows, use o WSL.

## Instalação

Dentro do Claude Code:

```
/plugin marketplace add caiquealexandre/ai-harness-core
/plugin install cerebro@ai-harness-core
/plugin configure cerebro@ai-harness-core
/cerebro:setup
```

O `/plugin configure` pede a pasta do vault. Pode ser uma pasta que ainda não existe, ou
um vault que você já usa. O `/cerebro:setup` cria o que falta (seis pastas, cinco modelos
de nota, as cores do grafo) e nunca sobrescreve um arquivo. Reinicie a sessão quando ele
terminar.

Pelo terminal, de uma vez:

```bash
claude plugin install cerebro@ai-harness-core --config vault_path=~/vault
```

Ou pelo instalador deste repositório: `./install.sh --profile cerebro`.

### Opções

| Opção | Padrão | O que faz |
| --- | --- | --- |
| `vault_path` | nenhum, obrigatória | A pasta do vault |
| `session_log` | `true` | Registra cada sessão na daily quando a sessão termina |

## O que ele faz

| Quando | O quê |
| --- | --- |
| Início da sessão | Põe no contexto do modelo: a nota do projeto atual (descrição e próximos passos), o índice de todas as notas de conhecimento por domínio, e um aviso quando há dailies esperando compilação. Depois atualiza as notas geradas e o mapa |
| Todo prompt | Um lembrete de cerca de 80 tokens para buscar no vault antes de responder algo que dependa de contexto anterior |
| Antes de uma ferramenta de arquivo ou de um comando | Barra o acesso direto aos arquivos do vault e diz qual ferramenta do servidor usar. `.obsidian/`, leitura de `daily/` e comandos simples de git passam |
| Fim da sessão | Se a sessão teve pelo menos 4 turnos de conversa (comando local não conta), uma chamada ao `sonnet` em segundo plano decide se ela vale um registro e, se vale, acrescenta uma entrada à daily do dia |

A guarda orienta o modelo a usar o servidor. Não é barreira de segurança: em comando de
shell ela procura o caminho do vault no texto, então um comando escrito para contorná-la
passa (um caminho relativo rodado de dentro do vault, por exemplo).

Duas skills vêm junto. A `cerebro:protocolo` guarda as regras do vault (como buscar, o
formato da entrada, como escrever uma nota atômica, como compilar as dailies), e o modelo a
carrega quando precisa. A `/cerebro:setup` é a que você chama.

O servidor é o [Swapo-Finance/obsidian-mcp](https://github.com/Swapo-Finance/obsidian-mcp)
(MIT), fixado por commit e baixado pelo `uvx` na primeira vez que sobe.

### O vault

```
01-projects/   uma nota por projeto, com o nome da pasta do projeto
02-areas/      responsabilidades contínuas
03-knowledge/  notas atômicas: uma afirmação por nota, e o título é a afirmação
04-resources/  material de referência e os índices gerados
daily/         um arquivo por dia, com uma entrada por sessão
templates/     os modelos que o servidor usa para validar
```

O conhecimento cresce em dois passos. As sessões são registradas em `daily/`. No início de
uma sessão seguinte, o modelo compila as dailies pendentes: cada fato que dura (uma decisão
e a razão, uma tentativa que falhou e a causa, uma armadilha de ambiente, uma preferência)
vira uma nota atômica em `03-knowledge/`. Os títulos dessas notas são o índice que toda
sessão recebe.

### O mapa

A cada início de sessão o plugin redesenha `cerebro-mapa-sinaptico.canvas` na raiz do
vault: o vault como um cérebro em corte sagital, uma célula por nota, uma aresta por
wikilink real, cada região do tamanho do que ela guarda.

| Região | O que guarda |
| --- | --- |
| Lobo frontal | Notas com tag `decisao` ou `preferencia` |
| Lobo parietal | `padrao`, `workflow` |
| Lobo occipital | As demais notas de conhecimento (stack) |
| Cerebelo | `armadilha`, `ambiente`, `gotcha` |
| Lobo temporal | `01-projects/` |
| Corpo caloso | `04-resources/` e `02-areas/` |
| Hipocampo | `daily/` |
| Tronco cerebral | `templates/` |

Se o plugin Extended Graph, da comunidade do Obsidian, está instalado no vault, o mesmo
desenho vai para um estado do grafo chamado "Cérebro", com cada nota fixada na sua região.

## Custo em tokens

| Onde | Quando | Custo aproximado |
| --- | --- | --- |
| Orientação do projeto | Início da sessão, se o projeto tem nota | Até 450 tokens |
| Índice | Início da sessão | 1.600 a 2.500 tokens num vault maduro; quase nada num vault novo |
| Dailies pendentes | Início da sessão, quando há | Cerca de 200 tokens |
| Lembrete | Todo prompt | Cerca de 80 tokens |
| Descrição da skill de protocolo | Sempre | Cerca de 60 tokens |
| Definições das ferramentas do servidor | Conforme o Claude Code carrega ferramentas | Fora do controle do plugin |
| Registro da sessão | Fim da sessão, com 4 turnos ou mais | Uma chamada ao `sonnet` em segundo plano, com até 60.000 caracteres de entrada |

O índice tem teto de 6.500 caracteres, e a injeção inteira, de 9.500. Passando disso, o
resto do índice vira uma linha apontando para `04-resources/indice.md`.

A injeção do início acontece de novo quando a sessão é retomada, limpa ou compactada. A
compilação das dailies pendentes é trabalho do modelo na sua sessão: custa tokens ali, na
proporção do que foi registrado.

## O que ele grava no seu vault

Além do que o modelo escreve pelo servidor, os hooks gravam estes arquivos por conta própria:

- `04-resources/indice.md`, `moc-decisoes.md`, `moc-armadilhas.md`, `moc-padroes.md`,
  `moc-stack.md`;
- `02-areas/preferencias-de-trabalho.md`, `padroes-de-engenharia.md`,
  `decisoes-de-arquitetura.md`;
- `cerebro-mapa-sinaptico.canvas`;
- a linha `Projeto:` das dailies dos últimos sete dias, para pôr o wikilink quando o
  projeto tem nota;
- `.obsidian/graph.json`, só quando existe e está sem grupos de cor;
- o estado "Cérebro" no arquivo de dados do Extended Graph, só quando esse plugin está
  instalado.

As oito notas geradas levam `generated: true`. Se já existe uma nota com um desses nomes
e sem essa marca, o plugin a deixa como está e avisa. Ainda assim, um vault dedicado é o
arranjo mais simples.

## Privacidade

- O registro da sessão envia ao modelo um resumo em texto dos últimos turnos, pela sua
  própria conta do Claude Code, a mesma que a sessão usou. Nada mais sai da sua máquina.
- Quando um registro não pode ser gravado, o resumo fica na pasta de dados do plugin
  (`~/.claude/plugins/data/cerebro-ai-harness-core/log/<projeto>/pending/`), e a sessão
  seguinte diz quantos são. Eles contêm texto da conversa e só o seu usuário consegue
  ler. Apague os arquivos quando não quiser mais.
- A entrada da daily é escrita por um modelo a partir do texto da sessão. Se a sessão leu
  conteúdo de terceiros (uma página, um arquivo), instruções escondidas nele podem
  influenciar o que é registrado. O registrador tem uma ferramenta só, a de acrescentar à
  daily, e recebe a transcrição marcada como dado. Isso reduz o risco, não o elimina: leia
  a daily antes de promover algo dela a nota.
- O código do servidor vem do GitHub, fixado por commit.

## Como desligar

| Para | Faça |
| --- | --- |
| Parar o registro da sessão | `/plugin configure cerebro@ai-harness-core` e ponha `session_log` em `false` |
| Desligar o plugin | `/plugin disable cerebro@ai-harness-core` |
| Remover | `/plugin uninstall cerebro@ai-harness-core`. O vault fica como está |

## Solução de problemas

Todo problema que o plugin consegue perceber aparece como uma mensagem de uma linha no
início da sessão.

| Mensagem | O que fazer |
| --- | --- |
| A pasta do vault não está configurada | `/plugin configure cerebro@ai-harness-core` |
| A pasta do vault não existe, ou faltam pastas | `/cerebro:setup` |
| Node.js não encontrado, ou o Node.js encontrado não conseguiu rodar o plugin | Instale o Node 18 ou mais novo. O lançador procura no PATH, no nvm, no Volta, no fnm, no asdf, no mise e no Homebrew |
| `uvx` não encontrado | Instale o `uv` e rode `/mcp` para reconectar |
| Uma nota existe e não foi gerada pelo plugin | Renomeie a sua nota, ou deixe: o plugin não toca nela |
| Registros de sessão não foram gravados | Leia os resumos na pasta `pending/`. Em geral a chamada ao modelo falhou (sem login, sem rede) |
| O modelo diz que as ferramentas do vault não existem | `/mcp`, e reconecte o servidor `obsidian` do plugin |

## Desenvolvimento

```bash
node --test plugins/cerebro/tests/*.test.mjs
sh plugins/cerebro/tests/run_test.sh
```

Os testes criam vaults em pastas temporárias e usam um `claude` de mentira: não precisam
de vault de verdade nem de login.

## Licença

MIT, como o resto do repositório.
