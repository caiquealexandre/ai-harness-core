---
name: avaliar-evolucao
description: Avalia se o projeto precisa de fila, cache, outro banco ou outra mudança técnica, comparando com manter o que existe. Entrega recomendação; não instala nem migra.
argument-hint: "[objetivo ou dificuldade] [uso e evidências conhecidos] [restrições de custo, hospedagem, equipe e contratos]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para fechar objetivo, escopo, limites e critério de pronto. Se a skill faltar, avise e não simule o alinhamento.

## Entrada

Problema ou oportunidade, uso conhecido (volume, concorrência, tempos, falhas, ou o que se ignora) e restrições. O que faltar entra no alinhamento.

## Limites

- Só avalia. Sem instalar pacote, criar serviço, alterar código ou configuração, migrar dados ou ligar cobrança. O projeto termina como começou.
- A recomendação não autoriza implementar; isso é outra tarefa, escolhida pela pessoa.

## Etapas

1. **Necessidade.** Leia instruções, docs e o código ligado ao objetivo; anote stack, infraestrutura, limites conhecidos e evidências. Amarre a proposta a algo que o produto precisa e que se possa observar; separe volume medido, previsão e suposição. Faltando medida, proponha a menor coleta ou experimento que decida a questão.
2. **Escala real.** Não crie problema de escala. Se a solução atual já atende, recomende mantê-la e diga quais sinais justificariam reavaliar.
3. **Alternativas.** Poucas, viáveis e ligadas ao problema observado, sempre com "manter como está" e "ajuste simples com o que já existe". Fila adia trabalho, cache reaproveita resultado, banco guarda a verdade: papéis distintos, avaliados um a um, e o produto (Redis ou outro) vem depois do papel.
   - Trabalho assíncrono: duração, resposta ao usuário, persistência das tarefas, novas tentativas, execução duplicada e idempotência, falhas, ordem, acompanhamento.
   - Cache: o que pode ficar velho e por quanto tempo, invalidação, separação por usuário, comportamento quando o cache cai.
   - Banco (por exemplo, SQLite para PostgreSQL): forma dos dados, consultas e transações, escrita concorrente, integridade, backup e restauração, operação, encaixe nas ferramentas atuais.
4. **Fontes.** Documentação oficial atual e compatibilidade de versões; Context7, se houver, sem dado privado. Preços e limites vêm de fonte oficial, com data, separando valor conhecido de estimativa e suas premissas.
5. **Custo completo.** Compare benefício, esforço de implementar, manutenção, operação, custo, limites, dependência de fornecedor, dados que passariam a sair para terceiros, efeito nos testes e chance de perder ou corromper dados.
6. **Transição.** Só para a recomendada: consumidores afetados, compatibilidade, preparo dos dados, backup com restauração provada, validação e volta atrás, incluindo o destino dos dados gravados depois da troca ("voltar a configuração" não resolve). Opção descartada não ganha plano; entre as que resolvem, fique com a menor.

## Entrega

- Evidências e comparação curta das alternativas.
- Recomendação clara entre manter, medir mais ou adotar uma mudança concreta, com o motivo e por que as outras saíram.
- O que a recomendada resolve, o que não resolve e as decisões que ainda cabem à pessoa.
- Uma próxima tarefa curta e com critério de verificação, para testar ou implementar a escolha.

Pare antes de qualquer instalação ou migração.
