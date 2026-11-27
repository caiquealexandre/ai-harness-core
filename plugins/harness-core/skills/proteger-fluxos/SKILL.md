---
name: proteger-fluxos
description: Cria e roda testes confiáveis para os fluxos principais e riscos de negócio, sem mudar o produto. Para quando uma mudança pode quebrar algo importante sem verificação.
argument-hint: "[fluxos e resultados esperados] [riscos: erros, permissões, limites]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para alinhar contexto, objetivo, escopo, restrições e critério de pronto. Sem a skill, avise do impedimento e não simule.

## Entrada

Fluxos com o resultado esperado de cada um e os riscos a proteger (dado inválido, acesso indevido, conflito, limite). O que faltar entra no alinhamento.

## Limites

- Escrever e rodar testes está autorizado. Comportamento do produto e alterações locais da pessoa ficam como estão.
- Nenhuma funcionalidade nova, nenhuma regra de negócio alterada para o teste passar.
- Só dados fictícios e recursos locais descartáveis: sem banco de produção, credencial real, pagamento ou mensagem enviada. Não apague dados existentes, nem no preparo nem na limpeza.

## Etapas

1. Mapeie: docs de produto, fluxos implementados, testes atuais, ferramenta, comandos e convenções. Leia scripts e hooks antes de rodá-los.
2. Para cada risco, defina o que se vê quando ele acontece e o resultado que o projeto sustenta. Regra ambígua: peça só a decisão necessária e siga com os casos independentes. Fluxo pedido que não existe no código: relate, não invente funcionalidade para testar.
3. Escolha o nível: unitário para regra isolada, integração para fronteira entre componentes, poucos ponta a ponta para jornada que só assim se prova.
4. Reaproveite a estrutura de testes. Sem nenhuma, configure o mínimo compatível pela documentação atual, mantendo gerenciador de pacotes e lockfile. Não traga segunda ferramenta para o que a atual já cobre.
5. Cubra o caminho principal e as falhas que pertencem aos fluxos escolhidos: entrada inválida, dado ausente, permissão, duplicação, limite. Verifique resultado, efeito e acesso negado. Descarte teste que espelha a implementação, confere constante ou checa que o mock devolveu o que foi configurado.
6. Isole: controle relógio, aleatoriedade e serviços externos quando preciso. Simule só a fronteira externa e declare que o mock não prova o serviço real. Cada teste roda em qualquer ordem, limpa só o que criou e não usa espera fixa. Rode a suíte nova mais de uma vez para flagrar instabilidade.
7. Prove que os testes pegam falha: confirme que testam o pretendido e, quando viável, numa cópia descartável fora do diretório da pessoa (cópia da pasta, ou `git worktree` temporário levando os testes novos ainda sem commit), injete o defeito que cada teste deveria pegar e veja-o falhar. Registre o que ficou comprovado.
8. Defeito real do produto: registre reprodução e esperado e deixe o teste falhando. Não afrouxe a expectativa, não pule o teste, não mude regra sem decisão. A correção é a próxima tarefa (`/harness-core:corrigir-bug`).
9. Rode os testes novos e os existentes afetados. Quando possível, ligue o comando à rotina automatizada que já existe, sem credencial real.

## Entrega

Cenários cobertos (fluxo, risco, teste), comandos com saída, tempo de execução, o que os mocks não provam e o que segue sem verificação contra dependência real, bloqueios e o comando para repetir. Porcentagem de cobertura não basta como prova de que os fluxos estão protegidos.
