---
name: corrigir-bug
description: Acha a causa de um erro, prova com teste de regressão e corrige no ponto certo. Para falha, resultado errado ou algo que só funciona às vezes.
argument-hint: "[erro observado] [resultado esperado] [reprodução ou a investigar] [escopo]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para alinhar contexto, objetivo, escopo, restrições e critério de pronto. Sem a skill, avise do impedimento e não simule.

## Entrada

Sintoma, comportamento esperado, passos de reprodução (ou "a investigar") e módulo ou fluxo afetado. O que faltar entra no alinhamento.

## Limites

- Diagnóstico, correção e validação estão autorizados, restritos à causa deste erro. Alterações locais existentes ficam intactas.
- Sem publicar, sem tocar produção, sem cobrança ou envio de mensagem reais. Dados fictícios.
- Logs só os necessários, sem segredos nem dados pessoais.
- Não mascare: nada de engolir exceção, afrouxar validação ou somar retry e espera arbitrária.
- Outros defeitos encontrados no caminho: anote, não corrija.

## Etapas

1. Contexto: leia as instruções do projeto, o código envolvido, quem o chama e os testes atuais. Leia scripts antes de rodá-los. Anote versões e condições relevantes.
2. Reproduza localmente ou em ambiente de teste e registre esperado contra observado. Se não reproduzir, confronte hipóteses com evidências e investigue o que as separa (configuração, dados, versão, ambiente). Nada de mudança especulativa para encerrar; pergunte à pessoa só o que código e testes não mostram.
3. Causa: siga o fluxo da entrada até a falha (validação, estado, dados, integrações), uma hipótese por vez. A última linha do stack trace é pista, não prova. Se antes funcionava, `git log` ou `git bisect` apontam a mudança culpada. Defeito em código compartilhado: examine todos os chamadores. Hipótese sobre biblioteca: doc da versão instalada.
4. Prova de regressão: a menor que sirva, teste de comportamento ou reprodução automatizada com as ferramentas do projeto. Rode antes de corrigir e confirme que falha por este defeito, não por outro motivo.
5. Corrija no ponto responsável, mantendo contratos e tratamento de erro; ajuste os chamadores necessários. Sem refatoração, upgrade ou dependência alheia ao defeito. Causa fora do escopo (terceiro, infraestrutura, dado corrompido): pare e relate.
6. Rode a prova de novo, depois os comportamentos vizinhos que a mudança alcança e a suíte afetada. Sem automação viável, registre a reprodução manual e esse limite.

## Entrega

Causa confirmada, arquivos alterados, como reproduzir antes e verificar depois, comandos com resultado, a prova de regressão e falhas que já existiam. Diga bloqueios e limites com clareza. Declare corrigido só com evidência do comportamento certo nas condições investigadas.
