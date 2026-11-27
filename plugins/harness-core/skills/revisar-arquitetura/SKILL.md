---
name: revisar-arquitetura
description: Diagnostica acoplamento e organização de um módulo ou do projeto, com evidência em arquivo e linha, e propõe um plano curto de refatoração. Só revisa.
argument-hint: "[escopo] [dificuldade de manutenção] [restrições a preservar]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para fechar objetivo, escopo, limites e critério de pronto. Se a skill faltar, avise e não simule o alinhamento.

## Entrada

Escopo, dificuldade concreta de manutenção (ou "avaliar os fluxos principais") e contratos a preservar. O que faltar entra no alinhamento.

## Limites

- Só revisa: código, dependências, configuração e estado do Git ficam intocados. Ler o histórico (`git log`) é permitido.
- Não implemente a refatoração, nem um piloto dela.
- Equipe, estágio do produto e carga entram só quando conhecidos; o que faltar vira limitação declarada, nunca requisito inventado.

## Etapas

1. **Contexto.** Leia instruções do projeto, docs de produto e arquitetura e manifestos. Anote stack, convenções do framework, interfaces públicas e a organização de fato, não a que as pastas sugerem.
2. **Fluxos.** Escolha de dois a quatro fluxos representativos; em "projeto inteiro", declare a amostra. Siga cada um pelo caminho real: entrada, validação, autorização, regra, integração, persistência. Inclua chamadores e contratos dos pontos suspeitos. Toda observação leva `caminho:linha`.
3. **Acoplamento.** Procure regra duplicada ou espalhada, responsabilidades misturadas, ciclos, acesso a dados que fura fronteiras existentes e módulos que só mudam juntos. `git log --name-only` mostra arquivos que costumam entrar no mesmo commit e confirma o que a leitura só sugere. Julgue nomes e coesão pelo custo de entender e alterar.
4. **Filtro.** Achado exige consequência concreta. Arquivo grande, pasta incomum ou falta de um padrão famoso não bastam, e camadas, repositories ou abstrações novas só entram com necessidade demonstrada. Separe defeito de gosto e registre as fronteiras que já funcionam. Se a conclusão depender do framework, confira a documentação oficial da versão em uso.
5. **Propostas.** Para cada problema confirmado: impacto, arquivos, a menor mudança que ataca a causa, comportamento a manter e a prova disso. Diga se os testes cobrem o fluxo; se não cobrem, a primeira tarefa é criar essa rede. Separe ajuste local de mudança em contrato, persistência ou integração; nestas, liste consumidores afetados e a transição. Nada de reescrita; limpeza pura vai para `/harness-core:sanear-projeto`.

## Entrega

- Mapa curto de fluxos e dependências.
- Achados por impacto, com evidência; os demais relevantes à parte.
- Plano em ordem de prioridade, com até cinco tarefas executáveis, cada uma com objetivo, limite e prova de que o comportamento se mantém.
- O que foi inspecionado, o que ficou sem verificar e as hipóteses ainda sem prova.

Sem nota de qualidade e sem declarar a arquitetura validada pela aparência das pastas.
