<!-- ai-harness-core:início -->
## Divisão de trabalho com o Codex

- Claude: planejamento, arquitetura, decisões, diálogo comigo e revisão final.
- Delegar ao subagente `codex:codex-rescue` quando a tarefa for de execução delimitada:
  implementar a partir de um plano já aprovado, corrigir bug com reprodução clara,
  escrever testes, refatoração mecânica, migração repetitiva.
- Antes de delegar: escrever um prompt fechado, com objetivo, arquivos e critério de pronto.
- Depois de cada entrega do Codex: revisar o diff antes de seguir.
- Antes de considerar uma feature pronta: rodar `/codex:review`.
- Não delegar: modelo de dados, segurança, contratos de API, nada ambíguo.
<!-- ai-harness-core:fim -->
