---
name: sanear-projeto
description: Remove arquivos, código e dependências sem uso, com prova de desuso, sem mudar o comportamento, e valida contra o estado inicial.
argument-hint: "[pasta, módulo ou projeto inteiro] [itens a preservar ou 'nenhuma restrição']"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para fechar objetivo, escopo, limites e critério de pronto. Se a skill faltar, avise e não simule o alinhamento.

## Entrada

Escopo (em projeto grande, sugira começar por um módulo) e o que preservar. O que os argumentos não trouxeram entra no alinhamento.

## Limites

- Executa a limpeza comprovada e valida. O comportamento do produto não muda.
- Não descarte trabalho da pessoa (reset, checkout por cima, stash). Com mudanças não commitadas, não as toque e peça no alinhamento que ela faça um commit ou cópia de restauração.
- Não publique nada e não limpe dados.

## Etapas

1. **Linha de base.** Leia instruções, docs e manifestos; anote stack, gerenciador, arquivo de trava, comandos, workspaces e estado do Git. Leia cada script antes de rodar. Execute lint, tipos, testes e build do escopo e guarde o resultado real, falhas antigas incluídas. Se uma falha impedir provar que certa remoção é segura, preserve o item e diga por quê.
2. **Candidatos.** Imports não usados, trechos que nunca executam, arquivos que ninguém referencia, cópias redundantes, saída de build commitada por engano e pacotes sem função hoje.
3. **Prova de desuso.** Procure referências em código, configuração, scripts, testes, CI, documentação operacional e geradores. Lembre do que a busca textual não vê: import dinâmico, convenção do framework, asset citado por string, binário de pacote chamado em script, dependência de outra biblioteca, export consumido fora do repositório. Busca vazia ou alerta de ferramenta não provam desuso, e componentes parecidos não são duplicata por isso.
4. **Comentários.** TODO ou comentário antigo só sai com prova de que perdeu o propósito; avisos de limitação real, histórico útil e arquivos de função desconhecida ficam.
5. **Remover.** Só o que tem evidência, em lotes pequenos e coesos, fáceis de reverter. Dependência sai pelo gerenciador já adotado, que acerta manifesto e trava juntos. Nada de atualizar versões, reorganizar arquitetura, reescrever funcionalidade ou instalar analisador por hábito. Migração, dado, volume e arquivo local da pessoa não saem por serem velhos. Na dúvida, mantenha, registre o que falta provar e siga com o restante.
6. **Validar.** Depois de cada lote, verifique os pontos afetados. No fim, repita a linha de base, compare e corrija qualquer regressão causada pela limpeza.

## Entrega

- Itens removidos, com caminho, motivo e a evidência de que eram dispensáveis.
- Dependências removidas e o que mudou nos arquivos de dependências.
- Resultado inicial e final dos comandos de fato executados.
- Itens mantidos por dúvida, falhas preexistentes e validações bloqueadas.

Nada é dado como validado sem a verificação ter rodado. Pare quando o escopo estiver limpo e verificado; problemas de arquitetura viram próximas tarefas (`/harness-core:revisar-arquitetura`).
