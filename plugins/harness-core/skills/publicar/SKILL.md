---
name: publicar
description: Publica a aplicação em produção com banco, domínio e HTTPS, e deixa o deploy automático a cada push na main. Use só quando a pessoa pedir explicitamente.
argument-hint: "[provedores, se não forem os padrões] [domínio desejado, opcional]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming`, sem questionário nem plano genérico: descubra primeiro
(etapa 1) e alinhe numa mensagem só. Sem a skill, avise e não simule. O objetivo é o deploy
concluído, não um tutorial.

## Entrada

Nada obrigatório. Padrões, até o projeto ou a pessoa dizerem outra coisa: produção, DigitalOcean
App Platform, Supabase só no que o projeto usa, DNS na Cloudflare sem proxy, `main` publicando a
cada push. Provedores e domínio podem vir na chamada; o resto se descobre.

## Alinhamento

Mostre uma vez as decisões descobertas e as ações externas: criar ou reaproveitar app e banco
(com a opção mínima compatível e o custo atual de cada recurso cobrado), instalar CLI oficial que
falte, gravar variáveis e segredos no provedor, ligar o repositório à hospedagem, commit e push
do setup na `main` (ou PR), registros DNS. Aprovada a lista, siga sem novas paradas, exceto:

- login, criação de conta, MFA, CAPTCHA ou autorização: abra a tela oficial, diga a ação exata e espere o aviso;
  confira sessão e conta antes de retomar (tempo passado não prova login) e adiante o que não
  depende disso;
- contas ou recursos indistinguíveis: peça a escolha na hora de usar;
- recurso cobrado fora da lista aprovada: mostre a opção mínima e o custo atual e espere aprovar;
- mudança destrutiva, migração de dados, troca de serviço em uso ou de delegação DNS;
- domínio ausente: pergunte só na etapa 5, seguindo antes pela URL provisória.

Uma pergunta por vez, com a opção recomendada. Sem formulário de orçamento.

## Limites

- Não compre nem transfira domínio, não contrate extra, não contorne política de acesso.
- Senha, token, código e cartão nunca pelo chat; use o cofre de cada provedor. Nenhuma credencial
  em Git, log, captura, argumento de comando ou histórico.
- O que o projeto já usa prevalece: não migre produção funcional de provedor nem troque App
  Platform por Droplets em silêncio.
- App e banco na mesma região, perto do público; o menor tamanho que comporte aplicação e dados;
  nada extra sem motivo.
- Conectores, APIs e CLIs oficiais; navegador (Agent Browser ou outro) para login e painel.
  Instale só ferramenta oficial indispensável.
- Documentação oficial atual e Context7, sem segredo nas consultas.
- Preserve alterações da pessoa; separe configuração local da de produção.
- Não atualize a aplicação inteira nem crie biblioteca, banco ou funcionalidade para exibir o deploy.
- Anote progresso e recursos criados, sem segredos, para retomar sem duplicar.

Com App Platform, Supabase ou Cloudflare, leia `references/provedores.md` antes da etapa 2.

## Etapas

1. **Descobrir.** Runtime, build e start, porta, diretório (em monorepo, qual app), banco,
   variáveis, domínio, remoto Git, proteções da `main` e recursos já criados. Não pergunte o que
   arquivos e ferramentas respondem, nem ambiente, branch ou framework.
2. **Dados.** Banco de produção certo, nunca o de desenvolvimento. Mantenha o ORM; o driver e a rede
   decidem tipo de conexão, pooler, TLS e limites, e a das migrações se testa à parte. Certificado
   sempre validado. Só o schema real necessário. Com dados: backup restaurável antes e transição
   autorizada; nunca reset ou recriação. Migrações versionadas numa etapa controlada, uma vez por
   deploy, e nada destrutivo automático nos próximos pushes.
3. **Aplicação.** Variáveis de build e de execução no escopo certo. Segredos no cofre da
   hospedagem, nunca na imagem nem no bundle do navegador; no Git, só nomes e exemplos fictícios.
   Chave pública não é credencial privilegiada; RLS e autorização ficam. URLs de autenticação e
   serviços extras só se usados. Build, start, porta e health check numa rota existente. Rode
   testes e verificações antes, sem tocar em dados reais nem em integrações em uso.
4. **Deploy automático.** Identifique repositório e dono pelo remoto e ligue-o à hospedagem com a
   `main` como origem; sem `main` ou remoto, trate o bloqueio, sem publicar em outro lugar. Uma só
   automação publica: gatilho nativo ou o workflow de deploy já existente (aí o nativo desliga).
   Verificações exigidas pelo projeto continuam, mas o gatilho nativo não espera por
   elas; CI novo só se precisar. Grave a configuração
   versionada completa (arquivo canônico existente, se houver), sem campo pendente nem valor de
   segredo, aplique-a no provedor e confirme ativa; arquivo no Git sozinho não configura.
   Documente como reaplicar infraestrutura, que não é o gatilho de código. Commit e
   push só deste setup, sem força, respeitando proteções. Antes, confira `origin/main..HEAD`:
   commit de outra tarefa parado na `main` local iria junto para produção. Se a `main` exige PR, abra-o e peça o
   merge, que vira o push observado. Acompanhe a implantação desse push e ligue commit à versão no
   ar. Commit vazio, deploy manual ou opção marcada no painel não provam o gatilho; sem
   observação, é pendência. Corrija por evidência, sem recriar recursos por tentativa, e valide na
   URL provisória antes de tocar em domínio em uso.
5. **Domínio e HTTPS.** Procure o domínio; faltando, pergunte agora, sem inventar nem comprar.
   DNS na Cloudflare não exige transferir o registro. Guarde o estado atual e preserve MX, TXT,
   SPF, DKIM, DMARC, CAA e registros de outros serviços. Confira DNSSEC e DS antes de mexer na
   delegação; não afrouxe proteção para fugir de erro. Use os valores que os serviços fornecem.
   Proxy ou CDN na frente mudam origem, `Host` e dono do certificado: siga o roteiro próprio.
   HTTPS válido, sem desligar TLS nem criar laço de redirecionamento; espere propagação sem recriar.
6. **Validar.** Saúde, commit e versão, dados, domínio e HTTPS. Exercite o essencial com dados
   fictícios e inofensivos: sem mensagem real, cobrança, carga ou exclusão. Procure erros e segredos
   expostos sem mostrar valores. Em falha, preserve ou recupere o serviço anterior;
   reverter código não desfaz schema, dados nem DNS. O que não foi verificado não é sucesso.
7. **Documentar** no guia de deploy do projeto e nas instruções dos agentes: produção sai da `main`
   (provedor, recurso, origem); arquivos que controlam o deploy e como aplicar mudança neles;
   como publicar (verificações, commit, push, sem setup manual); como acompanhar falhas e voltar
   de versão sem quebrar dados e migrações.

## Entrega

URL pública; estado de domínio e HTTPS; arquivos configurados; commit e implantação ligados;
prova do deploy automático; custos aprovados e recursos que seguem cobrando; pendências. Se o
domínio próprio depende da pessoa, diga, sem apresentar a URL provisória como domínio pronto.
