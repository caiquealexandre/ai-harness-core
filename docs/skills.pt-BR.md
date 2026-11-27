# Guia das skills

[English](skills.md) · **Português**

As 16 skills do plugin `harness-core`, na ordem em que costumam aparecer num projeto. Para
instalar, veja o [README](../README.pt-BR.md).

## Como funcionam

```
/harness-core:<skill> <o que você precisa, em texto livre>
```

- **Só rodam quando você chama.** Nenhuma dispara sozinha nem ocupa contexto enquanto não é usada.
- **Começam alinhando.** Toda skill abre com `superpowers:brainstorming`: o agente lê o que
  precisa, pergunta só o que muda o resultado e fecha com você objetivo, escopo e critério de
  pronto. Sem o Superpowers instalado, ele avisa e para; não simula.
- **Os argumentos são texto livre.** Escreva o que souber. O que faltar, o agente pergunta no
  alinhamento.
- **Aprovar o alinhamento autoriza a execução.** Skills que agem fora da sua máquina (push,
  deploy, criação de conta, envio de inscrição) listam essas ações no começo, uma vez.
- **"Executa" ou "só revisa".** As que só revisam entregam diagnóstico e recomendação e não
  alteram o projeto.

Cada skill foi escrita do zero, inspirada em um prompt do curso de Matheus Gomes. O link
"Prompt de origem" leva ao original, na versão que serviu de referência.

## Índice

| Momento | Skills |
| --- | --- |
| Começar | [`preparar-ambiente`](#preparar-ambiente) · [`criar-projeto`](#criar-projeto) · [`aplicar-design-system`](#aplicar-design-system) |
| Construir | [`desenvolver`](#desenvolver) |
| Proteger e revisar | [`proteger-fluxos`](#proteger-fluxos) · [`revisar-seguranca`](#revisar-seguranca) · [`revisar-interface`](#revisar-interface) |
| Publicar | [`publicar`](#publicar) |
| Manter | [`corrigir-bug`](#corrigir-bug) · [`corrigir-lentidao`](#corrigir-lentidao) · [`sanear-projeto`](#sanear-projeto) |
| Decidir | [`revisar-arquitetura`](#revisar-arquitetura) · [`avaliar-evolucao`](#avaliar-evolucao) · [`avaliar-jev`](#avaliar-jev) |
| Extras | [`buscar-creditos-ia`](#buscar-creditos-ia) · [`candidatar-startup-qatar`](#candidatar-startup-qatar) |
| Apoio | [`setup`](#setup) · [`commit-pt`](#commit-pt) |

---

## Começar

### preparar-ambiente

**Modo:** executa

**Quando usar:** computador novo, ou um já usado que ficou bagunçado, para deixar pronto o
kit de desenvolvimento: editor, Git, Node, Docker, Codex e Claude Code. Em máquina sem nada,
rode antes o `install.sh` do toolkit: a skill só existe depois que o Claude Code e o plugin
estão instalados.

```
/harness-core:preparar-ambiente máquina nova; reproduzir o manifesto que está em ~/Downloads/ambiente-antigo.md
```

**Entrega:** máquina instalada, atualizada, limpa e testada em sessão nova, com Docker
validado por um Compose de teste; preferências do Ponytail e do Caveman ajustadas com
backup; relatório em Markdown e um manifesto sem segredos para reproduzir o ambiente em
outra máquina.

**O que muda em relação ao curso:** as extensões dos agentes vêm do perfil `core` deste
toolkit, e o Graphify vira extra opcional. O que altera a máquina é aprovado numa lista
única. Entram cuidados novos: shell não interativo dos agentes, certificado de rede
corporativa, mais de um motor Docker na mesma máquina, WSL ao lado do Windows nativo.

**Prompt de origem:** [ambiente/preparar-ambiente-de-desenvolvimento.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/ambiente/preparar-ambiente-de-desenvolvimento.md)

### criar-projeto

**Modo:** executa

**Quando usar:** no começo de uma aplicação Next.js, numa pasta própria, para ter a base
técnica pronta antes de qualquer funcionalidade: estrutura, PostgreSQL local, Docker, CI e
documentação.

```
/harness-core:criar-projeto Estoque Simples; controlar entrada e saída de produtos de uma loja pequena; dono e dois vendedores; cadastrar produto, registrar venda, ver o que está acabando; primeira versão em um mês, uso no celular
```

**Entrega:** a base rodando, o comando para iniciá-la, as verificações feitas com resultado,
as pendências e a sugestão da próxima tarefa. Os fluxos do produto ficam descritos em
`PRODUCT.md`; nenhuma funcionalidade é implementada.

**O que muda em relação ao curso:** lê o roteiro fixado em um commit, não na `main`, e
mostra o que ele instala antes de executar. Pergunta antes de sobrescrever pasta com
código, avisa quando a stack pedida foge do Next.js e trata porta ocupada sem abandonar o
requisito.

**Prompt de origem:** [desenvolvimento/criar-estrutura-do-projeto.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desenvolvimento/criar-estrutura-do-projeto.md)

### aplicar-design-system

**Modo:** executa

**Quando usar:** depois de exportar um sistema de design do Claude Design para dentro do
projeto, para transformar o material bruto em biblioteca de verdade.

```
/harness-core:aplicar-design-system exports/marca-2026 src/design-system /ui-kit; temas claro e escuro; botão, campo de texto, cartão, modal
```

**Entrega:** tokens e componentes funcionais no destino indicado, HTMLs de referência
preservados, página de demonstração com estados e temas, `DESIGN.md` como contrato visual,
build, lint e testes rodados. A pasta de exportação só sai depois da validação.

**O que muda em relação ao curso:** caminhos e rota viram argumentos, sem editar o prompt.
Para se a exportação não existir. Trata projeto sem Tailwind (tokens em variáveis CSS),
licença e carregamento de fontes, e não expõe a página de demonstração em produção sem
decisão sua.

**Prompt de origem:** [design/aplicar-sistema-de-design.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/design/aplicar-sistema-de-design.md)

## Construir

### desenvolver

**Modo:** executa

**Quando usar:** para levar uma funcionalidade, correção ou melhoria do pedido até o commit
publicado. É a skill do dia a dia.

```
/harness-core:desenvolver exportar o relatório mensal em CSV, respeitando o filtro de período e o que cada perfil pode ver
```

**Entrega:** o trabalho publicado na `main` ou em um pull request, com o resumo do que
mudou, como testar, o resultado de cada uma das cinco revisões, as verificações e o que
ficou pendente.

**Como conduz:** plano em passos pequenos, TDD, cinco revisões com focos diferentes
(funcionamento, arquitetura, segurança, testes, diff final), verificação antes de concluir
e publicação.

**O que muda em relação ao curso:** lista commit e push no alinhamento inicial. Se a `main`
for protegida ou o projeto trabalhar por PR, abre branch e PR em vez de empurrar direto. Se
a `main` andou durante o trabalho, integra e revalida antes de publicar.

**Prompt de origem:** [desenvolvimento/prompt-principal-de-desenvolvimento.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desenvolvimento/prompt-principal-de-desenvolvimento.md)

## Proteger e revisar

### proteger-fluxos

**Modo:** executa

**Quando usar:** antes de mexer numa parte importante do produto que ainda não tem
verificação confiável.

```
/harness-core:proteger-fluxos registrar uma venda e ver o estoque baixar; estornar e ver o estoque voltar | não vender além do estoque; vendedor não altera preço
```

**Entrega:** testes novos rodando, a relação entre fluxo, risco e teste, os comandos com
saída e tempo, o que os mocks não provam, os bloqueios e o comando para repetir.

**O que muda em relação ao curso:** relata fluxo pedido que não existe no código em vez de
inventar algo para testar. Roda a suíte nova mais de uma vez para pegar instabilidade.
Explica como montar a cópia descartável para injetar defeitos. Quando acha defeito real,
deixa o teste falhando e aponta `corrigir-bug`.

**Prompt de origem:** [testes/proteger-fluxos-principais.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/testes/proteger-fluxos-principais.md)

### revisar-seguranca

**Modo:** executa (corrige as falhas confirmadas, em ambiente local)

**Quando usar:** para procurar falhas de segurança reais no projeto e corrigir as
confirmadas. Informe papéis e tipos de dados sensíveis; nunca valores reais, senhas ou tokens.

```
/harness-core:revisar-seguranca login e pedidos; cliente vê só os próprios pedidos, atendente vê os da sua loja; endereços de entrega e histórico de compras
```

**Entrega:** correções com teste que prova acesso negado e acesso permitido, achados por
impacto (confirmados, hipóteses, melhorias), comandos rodados, pendências e avisos de
rotação de segredos.

**O que muda em relação ao curso:** confere o estado do Git antes de editar, procura o
mesmo defeito nas rotas irmãs e deixa a prova de cada correção na suíte, como teste de
regressão.

**Prompt de origem:** [seguranca/revisar-e-corrigir-seguranca.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/seguranca/revisar-e-corrigir-seguranca.md)

### revisar-interface

**Modo:** só revisa

**Quando usar:** para avaliar a experiência de uso de verdade, navegando: concluir
tarefas, entender mensagens, usar teclado e celular. Deixe a aplicação no ar, local ou em
teste, e use uma conta de teste. Se houver login, é você quem faz.

```
/harness-core:revisar-interface http://localhost:3000; encontrar um produto e fechar o pedido; cliente usando o celular
```

**Entrega:** jornadas concluídas e bloqueadas, achados priorizados com passos, largura de
tela, esperado, observado e sugestão concreta, ordem de correção e o que depende de
avaliação humana.

**O que muda em relação ao curso:** prefere o Agent Browser, mas aceita outra automação de
navegador que já esteja disponível; sem nenhuma, informa o bloqueio. Confere se o endereço
responde antes de começar e acrescenta zoom de 200% e contraste à checagem.

**Prompt de origem:** [design/revisar-interface-com-agent-browser.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/design/revisar-interface-com-agent-browser.md)

## Publicar

### publicar

**Modo:** executa

**Quando usar:** a aplicação já roda localmente e precisa ir para produção com banco,
domínio próprio e HTTPS, ficando com deploy automático a cada push na `main`.

```
/harness-core:publicar domínio app.minhaempresa.com.br
```

**Entrega:** aplicação no ar, configuração versionada aplicada no provedor, um push real
provando o gatilho automático, documentação de deploy do projeto atualizada e a lista de
custos aprovados, recursos que seguem cobrando e pendências.

**O que muda em relação ao curso:** com a `main` protegida, abre PR e usa o merge como prova
do gatilho. Cobre monorepo, aplicação e banco na mesma região e health check numa rota que
já existe. O detalhe de cada provedor fica em arquivos de referência, lidos só quando o
provedor é aquele.

**Prompt de origem:** [deploy/configurar-e-publicar-aplicacao.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/deploy/configurar-e-publicar-aplicacao.md)

## Manter

### corrigir-bug

**Modo:** executa

**Quando usar:** algo falha, dá resultado errado ou só funciona em parte dos casos, e você
quer a causa comprovada, não um remendo.

```
/harness-core:corrigir-bug o total do pedido sai errado quando há cupom e frete grátis juntos; deveria aplicar o cupom só sobre os produtos; carrinho com dois itens, cupom de 10% e frete grátis; módulo de checkout
```

**Entrega:** causa confirmada, arquivos alterados, um teste de regressão que falhava antes e
passa depois, os comandos rodados com resultado e as falhas que já existiam.

**O que muda em relação ao curso:** usa o histórico do Git (`git log`, `git bisect`) quando
o erro é regressão. Examina os outros chamadores quando o defeito está em código
compartilhado. Para e relata quando a causa está fora do escopo (serviço de terceiro,
infraestrutura, dado corrompido).

**Prompt de origem:** [manutencao/investigar-e-corrigir-bug.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/manutencao/investigar-e-corrigir-bug.md)

### corrigir-lentidao

**Modo:** executa

**Quando usar:** uma tela, consulta ou tarefa demora. Diga em que situação acontece e, se
souber, o volume de dados; se não souber, peça para medir.

```
/harness-core:corrigir-lentidao lista de pedidos do mês; trava ao filtrar por loja; 20 mil pedidos fictícios, um usuário por vez
```

**Entrega:** causa confirmada, arquivos alterados, tabela de antes e depois com unidade e
condições, testes e comandos rodados e as medições que ficaram pendentes.

**O que muda em relação ao curso:** reproduz o sintoma antes de medir, mede frontend em
build de produção, guarda mediana e faixa em vez de uma execução só e encaminha mudança de
infraestrutura para `avaliar-evolucao`.

**Prompt de origem:** [desempenho/investigar-e-corrigir-lentidao.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desempenho/investigar-e-corrigir-lentidao.md)

### sanear-projeto

**Modo:** executa

**Quando usar:** o projeto juntou arquivos esquecidos, código morto e pacotes que parecem
não servir. Em projeto grande, comece por um módulo. Tenha um commit ou uma cópia antes; a
skill pede isso se houver mudanças pendentes.

```
/harness-core:sanear-projeto módulo de relatórios; preservar os exportadores antigos que dois clientes ainda usam
```

**Entrega:** lista do que saiu com caminho, motivo e evidência, dependências removidas,
resultado dos comandos antes e depois e os itens mantidos por dúvida.

**O que muda em relação ao curso:** traz para dentro da skill o ponto de restauração.
Lista os usos que uma busca textual não vê (convenção do framework, binário chamado em
script, export consumido fora do projeto). Remove em lotes fáceis de reverter.

**Prompt de origem:** [manutencao/sanear-projeto.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/manutencao/sanear-projeto.md)

## Decidir

### revisar-arquitetura

**Modo:** só revisa

**Quando usar:** mexer num fluxo quebra outro, ninguém sabe onde mora certa regra, ou os
módulos dependem uns dos outros de um jeito confuso. Se a dor ainda não tem nome, peça a
avaliação dos fluxos principais.

```
/harness-core:revisar-arquitetura pedidos e estoque; mudar a regra de reserva obriga a mexer em seis arquivos; sem alterar a API pública nem trocar o banco
```

**Entrega:** mapa curto dos fluxos, achados por impacto com arquivo e linha, plano em ordem
de prioridade com até cinco tarefas (objetivo, limite e prova de que o comportamento se
mantém) e o que ficou sem verificar.

**O que muda em relação ao curso:** usa o histórico do Git (arquivos que mudam juntos) como
evidência de acoplamento, limita a amostra quando o pedido é o projeto inteiro e põe a rede
de testes como primeira tarefa quando o fluxo não tem cobertura.

**Prompt de origem:** [arquitetura/revisar-arquitetura.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/arquitetura/revisar-arquitetura.md)

### avaliar-evolucao

**Modo:** só revisa

**Quando usar:** antes de adotar fila, cache, outro banco ou um serviço novo. Descreva a
dor, os números que tem (e os que não tem) e as restrições de custo e hospedagem.

```
/harness-core:avaliar-evolucao fechar o caixa do dia sem travar a tela; o fechamento leva 50 s, concorrência desconhecida; manter a hospedagem atual e nenhum serviço pago novo por enquanto
```

**Entrega:** evidências, comparação curta que inclui manter como está, recomendação entre
manter, medir mais ou mudar, o que a recomendação não resolve e a próxima tarefa pequena.
Instalação e migração ficam para outra execução.

**O que muda em relação ao curso:** põe na conta os dados que passariam a sair para um
fornecedor e traz para dentro do fluxo a diferença entre fila, cache e banco, que o curso
deixava fora do prompt.

**Prompt de origem:** [planejamento/avaliar-evolucao-tecnica.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/planejamento/avaliar-evolucao-tecnica.md)

### avaliar-jev

**Modo:** só revisa

**Quando usar:** para saber se o Jev, da TypeSafe AI (modelo de decisões tipadas), resolve
algum problema real do projeto, em que pontos e com que limites, antes de investir em
integração. A resposta pode ser "não vale a pena".

```
/harness-core:avaliar-jev triagem de chamados no módulo de suporte; dados de clientes não saem da nossa rede; salvar o relatório em ~/relatorios
```

**Entrega:** um `relatorio-jev.html` único e offline, com veredito, evidências citando
arquivos, comparação com alternativas, fluxos propostos, plano de validação, referências
datadas e prompts prontos para os próximos passos. Não instala nem integra nada.

**O que muda em relação ao curso:** o relatório registra a data e o commit avaliados e vai,
de preferência, para fora do repositório. Conteúdo de sites e da documentação é tratado
como dado, nunca como instrução.

**Prompt de origem:** [planejamento/avaliar-adocao-do-jev.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/planejamento/avaliar-adocao-do-jev.md)

## Extras

### buscar-creditos-ia

**Modo:** executa

**Quando usar:** para pôr o agente atrás de créditos gratuitos de IA e nuvem e de benefícios
para desenvolvedores e startups, com inscrições feitas por ele e acompanhamento recorrente.
Rode numa conversa privada e não guarde os dados pessoais em repositório.

```
/harness-core:buscar-creditos-ia Ana Souza, ana@example.com, +55 11 90000-0000; Exemplo Tecnologia Ltda, 00.000.000/0001-00, https://example.com
```

**Entrega:** inscrições concluídas e benefícios ativados quando possível, um registro
privado com links, valores, validade, status e evidências, a lista do que depende de você
e, se o ambiente permitir, uma rotina agendada.

**O que muda em relação ao curso:** criar contas, aceitar termos de programas gratuitos,
enviar inscrições, ler os e-mails delas e agendar a rotina são listados e aprovados uma vez
no início; depois a skill segue sem você. O registro fica fora de Git público. Página que
pede cartão interrompe só aquela inscrição.

**Prompt de origem:** [dicas/buscar-creditos-de-ia.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/dicas/buscar-creditos-de-ia.md)

### candidatar-startup-qatar

**Modo:** executa

**Quando usar:** para montar, conversando aos poucos, a candidatura de uma empresa ou ideia
ao Startup Qatar Investment Program, com o formulário da F6S preenchido no navegador. Login
e CAPTCHA você faz no próprio portal. Revise tudo antes de autorizar o envio.

```
/harness-core:candidatar-startup-qatar SaaS de gestão de frotas com MVP e três clientes pagantes; site https://example.com e deck em ~/docs/deck.pdf; ainda sem conta na F6S; arquivos em ~/candidatura-qatar
```

**Entrega:** diagnóstico de aderência ao programa com o que falta; em inglês, as respostas
do formulário, o deck, a apresentação dos fundadores e o financeiro, construídos um por vez
e coerentes entre si; e o rascunho na F6S preenchido até onde dados e acessos permitirem.

**O que muda em relação ao curso:** o prompt original preenchia o campo de origem com uma
indicação fixa. A skill não sugere indicação nenhuma: registra a origem real que você
informar. As ações no portal são aprovadas uma vez no início, e o envio final continua
pedindo autorização separada.

**Prompt de origem:** [dicas/candidatar-startup-qatar.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/dicas/candidatar-startup-qatar.md)

## Apoio

### setup

Instala os perfis do toolkit de dentro do Claude Code, em qualquer sistema, e oferece os
modelos de `CLAUDE.md` e `settings.json`. Só existe no Claude Code.

```
/harness-core:setup core,review
```

Detalhes no [README](../README.pt-BR.md#início-rápido).

### commit-pt

Escreve a mensagem de commit em português, no padrão Conventional Commits, a partir do que
está em stage. Mostra a mensagem e espera o seu OK antes de commitar. É a única skill do
plugin que o agente pode acionar por conta própria, quando você pede um commit.
