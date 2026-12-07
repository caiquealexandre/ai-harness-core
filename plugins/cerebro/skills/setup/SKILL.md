---
name: setup
description: "Cria o esqueleto do vault do plugin cerebro (pastas, modelos de nota e cores do grafo) e confere os pré-requisitos. Use só quando a pessoa pedir."
disable-model-invocation: true
---

# Setup do cerebro

Cria o que falta no vault configurado na opção `vault_path` do plugin. Nunca sobrescreve
um arquivo que já existe, então pode rodar num vault em uso.

## Passos

1. Leia o comando abaixo antes de rodar. Se o caminho entre aspas no fim dele ainda for
   uma variável (cifrão e chaves) em vez de uma pasta, a opção do plugin está em branco:
   não rode o comando e vá ao passo 3.

   Rode exatamente este comando, sem acrescentar nada antes nem depois. A guarda do vault
   só libera esta forma:

   ```bash
   sh "${CLAUDE_PLUGIN_ROOT}/hooks/run.sh" setup "${user_config.vault_path}"
   ```

2. Relate à pessoa, em poucas linhas, o que a saída mostrou:
   - o que foi criado e o que já existia;
   - o estado do `node` e do `uvx`. Sem `uvx` o servidor `obsidian` não sobe: passe o
     link de instalação do `uv` que a saída traz;
   - a pasta do vault.

3. Se o caminho estava em branco, ou se a saída mandar configurar o plugin: peça para
   a pessoa rodar `/plugin configure cerebro@ai-harness-core`, informar a pasta e chamar
   `/cerebro:setup` de novo. Não escolha a pasta por ela.

4. Confira se as ferramentas do servidor `obsidian` do plugin estão disponíveis nesta
   sessão (por exemplo `search_notes_tool`). Se não estão, o servidor tentou subir antes
   de a pasta existir: peça para a pessoa rodar `/mcp` e reconectar, ou reiniciar a
   sessão. O índice e a orientação do projeto entram a partir da próxima sessão.

## O que é criado

- Seis pastas: `01-projects`, `02-areas`, `03-knowledge`, `04-resources`, `daily` e
  `templates`.
- Cinco modelos de nota em `templates/`, que o servidor usa para validar cada pasta.
- `.obsidian/graph.json`, com as cores do grafo por tag e por pasta.

Não instale o Obsidian, o `uv` nem plugins do Obsidian pela pessoa. Diga o que falta e
como instalar.
