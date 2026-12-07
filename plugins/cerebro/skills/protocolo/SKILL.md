---
name: protocolo
description: "Regras do vault Obsidian do plugin cerebro: como buscar, registrar a sessão na daily, escrever nota atômica e compilar dailies pendentes. Use antes de escrever no vault e quando o início da sessão avisar de daily pendente."
---

# Protocolo do Cérebro

O vault é **um só para todos os projetos**: memória de longo prazo entre projetos. Não
substitui a busca no código nem os documentos do repositório. Cobre o que nenhum dos dois
diz: por que uma decisão foi tomada, o que já foi tentado e falhou, convenções que
atravessam módulos e projetos.

## Regra zero: só as ferramentas do servidor

Os arquivos do vault são acessados **só** pelas ferramentas do servidor `obsidian` do
plugin cerebro (`search_notes_tool`, `read_note_tool`, `create_note_tool` e as demais).
Nunca leia nem escreva o arquivo direto, por ferramenta de arquivo ou por comando. O
acesso direto pula a validação de modelo, de frontmatter, de slug e de wikilink que o
servidor faz: a nota entra quebrada e só falha depois, numa escrita sem relação. A guarda
do plugin nega esse acesso.

Se as ferramentas do servidor não estão disponíveis, o servidor não conectou. Diga isso à
pessoa e peça para rodar `/mcp`. Não contorne.

## Estrutura do vault

- `01-projects/`: um arquivo por projeto, com o nome da pasta do projeto em kebab-case.
- `02-areas/`: responsabilidades contínuas, sem data de fim.
- `03-knowledge/`: lições consolidadas e reutilizáveis, de todos os projetos.
- `04-resources/`: material de referência.
- `daily/`: registro por sessão, um arquivo por dia, compartilhado entre os projetos.
- `templates/`: os modelos que o servidor valida. Não escreva notas aqui.

Nunca crie nota na raiz do vault. Crie sempre na pasta certa, para o modelo valer.

## Quando buscar

O início de toda sessão injeta o índice: o nome de cada nota de `03-knowledge/`, agrupado
por domínio, com os domínios do projeto atual primeiro. O nome da nota **é a afirmação**,
então a lista já é conteúdo.

1. Antes de investigar, projetar ou decidir, varra o índice injetado.
2. Qualquer nome que toque a tarefa, **inclusive vindo de outro projeto**: leia com
   `read_note_tool` em `03-knowledge/<nome>.md` antes de formular hipótese.
3. Se o assunto não aparece no índice, use `search_notes_tool`. O índice injetado pode
   estar cortado; a lista completa está em `04-resources/indice.md`.
4. Não pergunte se deve buscar. Buscar é o padrão.

| Situação | Ação |
| --- | --- |
| Qualquer tarefa nova | Varrer o índice; ler as notas cujo nome toca a tarefa |
| A tarefa toca decisão passada, tentativa que falhou ou convenção entre módulos | Índice, depois `search_notes_tool`, antes de responder |
| Retomando trabalho de sessão anterior | `search_notes_tool` antes de responder |
| "O que eu já sei sobre X?" | Abrir o MOC do domínio antes de buscar |
| Prestes a criar nota | Buscar o título primeiro; atualizar a existente, nunca duplicar |
| "O que referencia X?" | `get_backlinks_tool` e `get_outgoing_links_tool` |
| Renomear ou mover nota | `rename_note_tool` e `move_note_tool`, que corrigem os links |
| Manutenção | `find_broken_links_tool` e `find_orphaned_notes_tool`; propor, nunca apagar sozinho |

## Regra de ligação

Tag **não** cria aresta no grafo do Obsidian: cria um nó de tag solto. Quem conecta notas
é o wikilink. A linha de projeto de uma entrada de sessão leva os dois:

```
Projeto: [[<slug>]] #projeto/<slug>
```

Ordem de escrita:

1. `search_notes_tool` por `<slug>`: a nota do projeto já existe?
2. Se não existe, crie `01-projects/<slug>.md` com `create_note_tool`, a partir de
   `get_note_template_tool`, **antes** de escrever a daily. A política de wikilink é
   estrita: link para nota inexistente é erro, não aviso.
3. Só então grave a entrada com o wikilink.

A seção `## Related` das notas de `01-projects/` e `03-knowledge/` segue a mesma regra:
preencha sempre que houver relação real (mesmo cliente, mesma stack, trabalho anterior
reaproveitado, padrão de trabalho em comum). `## Related` é a última seção de todo modelo.

## Entrada de sessão em `daily/`

Há duas formas, e as duas valem para o compile.

**Escrita por você, durante a sessão.** Quatro seções, e só as que têm conteúdo:

```
## Session — HH:MM — [projeto] assunto

Projeto: [[<slug>]] #projeto/<slug>

### Decisão
o que foi decidido e por quê, incluindo o que foi descartado

### O que falhou
tentativa que não deu certo e a causa: a classe de maior valor, porque não se
recupera lendo o código depois

### Armadilha
comportamento não óbvio de ambiente, ferramenta ou plataforma

### Preferência
convenção ou preferência de trabalho que a pessoa declarou
```

**Escrita pelo registrador do plugin, ao fim da sessão.** Uma chamada ao modelo em segundo
plano resume a sessão e acrescenta à daily, omitindo as subseções vazias:

```
## Session — HH:MM — [projeto] assunto

Projeto: <slug> #projeto/<slug>

### Context
### What I did
### Decisions
### Problems
### Consequences
### Preferences
### Stack
### Ideas
### Takeaway
```

A linha `Projeto:` do registrador sai sem wikilink, porque ele não confirma se a nota do
projeto existe. O início da sessão seguinte põe o wikilink nas dailies recentes.

Seção sem conteúdo é omitida, não fica vazia. `add_daily_note_tool` cria a daily do dia se
ela não existe e sempre acrescenta no fim do arquivo.

## Registro durante a sessão

Toda entrega é registrada **sem a pessoa pedir**, no fim da resposta em que a entrega
acontece:

1. Entrada de sessão em `daily/`, com `add_daily_note_tool`, na forma de quatro seções.
2. O que for durável (decisão, falha com causa, armadilha, preferência, padrão) vira nota
   atômica em `03-knowledge/` na mesma sessão, sem esperar o compile do dia seguinte.
3. Se `01-projects/<slug>.md` não existe, crie junto: `type: project`, `description` com o
   que o projeto é e a stack, tags `projeto/<slug>` e `stack/<tecnologias>`.
4. Preferência da pessoa (como ela quer o trabalho feito, o que ela veta) leva a tag
   `preferencia`.
5. Avise em **uma linha** o que foi registrado. Não peça permissão antes.

Único limite: a pessoa dizer para não registrar aquilo.

Corte entre a memória do vault e a do repositório: *"isso continua verdade se eu trocar
de projeto?"* Se sim, vai para o vault. Se não, fica na memória do próprio repositório.

## Nota atômica

O título do arquivo e a `description` são o índice. Com muitos resultados a busca devolve
só caminho, nome e `description`, sem trecho do conteúdo: são eles que decidem se a nota
é aberta.

- **Título é a afirmação**, em kebab-case:
  `cliente-http-reaproveita-conexao-mas-nao-o-token`, não `notas-http`.
- **`description` é a resposta**, não um rótulo. Quem ler só a `description` já consegue
  agir.
- Estrutura: `## Concept` (a regra), `## Application` (onde apareceu, com comando ou
  caminho concreto), `## Insights` (o que generaliza), `## Related` (wikilinks).
- Uma afirmação por nota. Acima de umas 150 linhas, divida.

## Tags

`#projeto/<slug>` · `#stack/<slug>` · `#decisao` · `#armadilha` · `#padrao` ·
`#preferencia` · `#area`

Os índices e o mapa são montados a partir dessas tags: `#decisao` e `#preferencia` vão
para o lobo frontal, `#padrao` para o parietal, `#armadilha` para o cerebelo, e o resto do
conhecimento para o occipital. `#ambiente` e `#gotcha` valem como `#armadilha`, e
`#workflow` como `#padrao`.

Antes de criar uma tag nova, rode `list_tags_tool` e reuse a que existe. Duas grafias da
mesma tag (`#stack/node-js` e `#stack/nodejs`) partem o índice em dois.

## Notas geradas: não edite

O início de cada sessão regenera, a partir do frontmatter de `03-knowledge/`:

- em `04-resources/`: `indice` (todas as notas por domínio e por projeto), `moc-decisoes`,
  `moc-armadilhas`, `moc-padroes` e `moc-stack`;
- em `02-areas/`: `preferencias-de-trabalho`, `padroes-de-engenharia` e
  `decisoes-de-arquitetura`.

São índice puro: uma linha por nota, com o link e a `description`. Levam `generated: true`
no frontmatter. **Nunca edite uma delas**, nem pelas ferramentas do servidor: a edição se
perde na sessão seguinte. Para mudar o que aparece, mude o título ou a `description` da
nota de origem.

O arquivo `cerebro-mapa-sinaptico.canvas`, na raiz do vault, também é gerado.

## Compile das dailies pendentes

Quando o início da sessão avisar que há daily pendente de compilação, leia
`references/compile.md` e siga o que está lá **antes** da tarefa da pessoa. Se ela pedir
para deixar para depois, deixe e não insista.

## Armadilhas das ferramentas de escrita

- `update_note_tool` **substitui a nota inteira** por padrão. Para acrescentar, use
  `merge_strategy="append"`. Para qualquer mudança parcial, leia a nota antes.
- `update_note_tool` exige `name` no frontmatter. A injeção automática de `name` só vale
  em `create_note_tool`.
- `edit_note_section_tool` casa a **primeira** ocorrência de um título repetido.
- `add_daily_note_tool` sempre acrescenta no **fim do arquivo**, nunca dentro de uma seção.
- `create_note_tool` não sobrescreve nota existente por padrão.

## Como saber se está funcionando

- **Partida fria**: numa sessão nova, pergunte algo que só o vault sabe. Se a resposta
  não vier, o problema é o título ou a `description` da nota.
- `find_broken_links_tool` e `find_orphaned_notes_tool` sem resultados.
- A razão entre notas em `03-knowledge/` e arquivos em `daily/` subindo. Se não sobe, o
  compile não está rodando.
- Busca que volta vazia sobre assunto já trabalhado é nota faltando: escreva na hora.
