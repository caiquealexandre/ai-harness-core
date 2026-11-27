---
name: desenvolver
description: Leva uma funcionalidade, correção ou melhoria do alinhamento ao commit publicado, com plano, TDD e cinco revisões. Use só quando a pessoa pedir explicitamente.
argument-hint: "[pedido: resultado, restrições, referências]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` e feche contexto, objetivo, escopo, restrições e aceite. Sem a skill, avise do bloqueio e não simule.

## Entrada

O pedido, com resultado esperado, restrições e referências. O que faltar vai ao alinhamento.

## Limites

- No alinhamento, liste o que sai da máquina: commit e push na `main`, ou PR.
- Aprovados solução e escopo, siga até o fim; pare só por decisão nova que mude escopo, custo ou risco.
- Siga instruções e padrões do projeto. Não perca dados, segredos nem alterações locais.
- API externa: Context7 ou doc oficial. Valide em ambiente de teste.

## Etapas

1. `superpowers:writing-plans`: passos curtos, cada um com sua verificação. Mostre e execute.
2. `superpowers:test-driven-development`: vermelho pelo motivo certo, código mínimo, refatorar no verde. Só documentação: valide o artefato, sem teste forçado.
3. `superpowers:requesting-code-review` em cinco rodadas, uma por foco: (1) atende ao pedido; (2) arquitetura, contratos, simplicidade; (3) segurança e integridade de dados; (4) testes, bordas, regressões; (5) diff final, docs, desempenho e acessibilidade quando couberem. Corrija só achado confirmado e valide antes da próxima; reexamine o que a correção tocou, sem inventar mudança nem repetir checagem. Prefira revisor independente, com o mesmo modelo e autenticação (passe o modelo se der); autorrevisão é declarada.
4. `superpowers:verification-before-completion`: aceite, suíte e demais checks, separando falha antiga de nova.
5. Publique na `main`: confira diff, remoto e `main` remota. Commit e push só do trabalho autorizado, sem misturar outras mudanças ou commits anteriores, sem commit vazio, force push ou burla de proteção. `main` protegida ou projeto que exige PR: branch e PR. Se a `main` andou, integre e revalide; confirme o commit no remoto. Bloqueado: preserve o trabalho, relate e não declare sucesso.

## Entrega

O que mudou, como testar, as cinco rodadas, verificações, pendências e commit ou PR.
