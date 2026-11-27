---
name: corrigir-lentidao
description: Mede uma tela, consulta ou tarefa lenta, acha o gargalo com evidência, aplica a menor correção e compara antes e depois nas mesmas condições.
argument-hint: "[fluxo lento] [sintoma e quando ocorre] [dados e carga ou 'a medir']"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para fechar objetivo, escopo, limites e critério de pronto. Se a skill faltar, avise e não simule o alinhamento.

## Entrada

Fluxo lento, sintoma e quando aparece, volume de dados e de uso (ou "a medir"). O que faltar entra no alinhamento.

## Limites

- Executa diagnóstico, correção pontual e comparação. Preserve resultado funcional, permissões e alterações já existentes (`git status` antes de editar).
- Trabalhe em máquina local ou ambiente de teste, com dados inventados. Sem carga em produção, sem serviço pago, sem mudança de infraestrutura.

## Etapas

1. **Reproduzir e medir.** Leia as instruções e o fluxo, veja ferramentas e versões e reproduza o sintoma antes de medir. Escolha a métrica que corresponde a ele: tempo da tarefa, resposta da API, número e duração de consultas, bytes transferidos, CPU ou memória. Anote ambiente, comando, dados, carga, rede simulada e estado dos caches. Frontend se mede em build de produção, não em modo de desenvolvimento; dados de usuários reais são outra categoria.
2. **Variação.** Rode várias vezes e guarde as amostras ou mediana e faixa. Uma execução não prova ganho, e percentil com poucas amostras é invenção.
3. **Gargalo.** Descubra onde o tempo se gasta: navegador, rede, servidor, banco ou integração. Busque a causa que as medidas sustentam: trabalho repetido, consulta em laço (N+1), dados a mais, bloqueio, renderização cara, recurso pesado, contenção. Use os diagnósticos existentes, leia scripts antes de rodar e consulte a documentação oficial da versão. `EXPLAIN` e afins só em base descartável.
4. **Hipótese.** Teste uma de cada vez. Faltando evidência, diga qual instrumentação ou dado falta e não otimize no escuro.
5. **Corrigir.** Faça a menor mudança que reduz o gargalo, com os padrões do projeto, sem alterar ordem dos resultados, filtros, consistência, autorização nem o tratamento de erro. Cache, fila, outro banco ou biblioteca nova não entram só pela promessa de velocidade; se a solução exigir infraestrutura, migração ou decisão de consistência, entregue a justificativa e o plano como próxima tarefa (`/harness-core:avaliar-evolucao`) sem executar.
6. **Provar.** Crie ou ajuste o teste do comportamento. Ganho se prova com medição controlada, não com teste de tempo que quebra em máquina ocupada.
7. **Comparar.** Meça de novo com dados, carga, configuração e caches equivalentes e anote diferenças inevitáveis. Confira consumo de recursos e fluxos vizinhos que a mudança possa afetar. Sem ganho confiável ou com regressão, revise a hipótese e desfaça só a sua alteração especulativa.

## Entrega

Causa confirmada, arquivos alterados, tabela antes/depois com unidade e condições de cada medida, testes e comandos executados e o que falta medir. Separe resultado local de evidência de produção; estimativa não se apresenta como medida.
