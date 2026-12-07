# Compile: promover a daily a conhecimento atômico

Uma daily é pendente quando é anterior a hoje, tem alguma entrada `## Session` e não tem
`compiled: true` no frontmatter. O início da sessão lista as pendentes.

Leia as dailies com `read_note_tool`. Tudo aqui é feito pelas ferramentas do servidor
`obsidian` do plugin cerebro.

## Para cada daily pendente

1. Leia a daily inteira.
2. Extraia cada fato **durável** como uma nota atômica em `03-knowledge/`, uma afirmação
   por nota. As classes que valem:
   - decisão, com a razão e o que foi descartado;
   - tentativa que falhou, com a causa;
   - armadilha de ambiente, ferramenta ou plataforma;
   - preferência da pessoa;
   - padrão ou convenção que se repete.

   Não promova o que o código ou o README já dizem, nem a narrativa da sessão.
3. Antes de criar, rode `search_notes_tool` pelo título. Se já existe nota sobre aquilo,
   **atualize**; nunca duplique.
4. Ligue cada nota ao projeto de origem e às notas relacionadas, na seção `## Related`,
   e ponha as tags `projeto/<slug>` e `stack/<slug>` que couberem.
5. Marque a daily com `compiled: true` no frontmatter. A daily fica: ela é a auditoria,
   caso a extração erre.
6. Diga à pessoa, em uma linha, o que foi promovido.

## De onde sai cada nota

| Na entrada escrita durante a sessão | Na entrada do registrador | Vira nota com a tag |
| --- | --- | --- |
| `### Decisão` | `### Decisions`, `### Consequences` | `decisao` |
| `### O que falhou` | `### Problems` | `armadilha` |
| `### Armadilha` | `### Problems`, `### Stack` | `armadilha` |
| `### Preferência` | `### Preferences` | `preferencia` |
| (qualquer uma) | `### Takeaway` | a da classe do fato |

`### Context`, `### What I did` e `### Ideas` são narrativa e pendência: não viram nota
por si. Uma ideia que ainda vale vai para a seção `## Next steps` da nota do projeto.

## Como escrever a nota

- Título é a afirmação, em kebab-case. É o que aparece no índice de toda sessão.
- `description` é a resposta, não um rótulo.
- `## Concept`: a regra. `## Application`: onde apareceu, com comando ou caminho
  concreto. `## Insights`: o que generaliza. `## Related`: os wikilinks.
- Wikilink só para nota que existe. A política é estrita e o servidor recusa o resto.

## Se a pessoa pedir para deixar para depois

Deixe, sem insistir. A daily continua pendente e o aviso volta na próxima sessão.
