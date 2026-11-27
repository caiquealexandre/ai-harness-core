---
name: preparar-ambiente
description: Prepara ou revisa um computador para desenvolver com Node, Docker, Codex e Claude Code, instalando, atualizando, limpando e validando. Use só quando a pessoa pedir explicitamente.
argument-hint: "[máquina nova ou existente] [manifesto de outra máquina, opcional] [extras já desejados]"
disable-model-invocation: true
---

Comece por `superpowers:brainstorming` para alinhar objetivo, escopo, limites e critério de
pronto. Sem a skill, avise e não simule. Se o Superpowers ainda não está instalado, faça só o
diagnóstico (etapa 1) e, com o OK da pessoa, instale apenas ele (`claude plugin install
superpowers@claude-plugins-official --scope user`); peça então uma
sessão nova ou `/reload-plugins`, porque plugin novo só carrega assim, e retome o alinhamento
antes de qualquer outra mudança. Se nem isso for possível, diga o que impede.

Execute; não entregue tutorial. Adapte comandos ao sistema, à arquitetura, ao shell e à data,
pela documentação oficial atual.

## Entrada

Espera saber se a máquina é nova ou já em uso, se há manifesto ou inventário de outra máquina
para reproduzir e se a pessoa já quer algum extra. Pergunte no alinhamento só o que faltar e o
diagnóstico não revelar.

## Autorização

No alinhamento, mostre de uma vez a lista do que vai mudar fora de qualquer projeto e peça
aprovação dela:

- instalar o que falta da base e atualizar as ferramentas globais de desenvolvimento já presentes;
- rodar o instalador do toolkit com o perfil `core`;
- alterar PATH, arquivos de inicialização do shell e a configuração dos agentes, com backup;
- dar ao Codex acesso amplo (arquivos, rede, sem aprovação de rotina);
- remover duplicatas confirmadas e resíduos;
- comandos que pedem privilégio de administrador, que a pessoa autoriza no próprio sistema.

Aprovada a lista, siga até o fim sem pedir de novo. Pare só para login, senha ou biometria,
reinício, custo, extra novo ou migração que não preserve o ambiente atual. Este pedido e as preferências explícitas da pessoa valem mais que fluxos de
skill que pediriam a mesma autorização outra vez.

## Limites

- Preserve projetos e suas dependências, lockfiles, credenciais, sessões, históricos e
  personalizações (no editor: perfis, atalhos, preferências e extensões).
- Backup antes de alterar configuração ou remover algo que guarde dados; anote como restaurar.
- Senha, token ou código nunca passam pelo chat. Abra o fluxo oficial e diga exatamente o que a
  pessoa deve fazer; confira a autenticação sem exibir credencial.
- Nada pago sem escolha da pessoa: licença de Docker, cobrança por API, troca da forma de login.
  Não mude provedor, modelo ou cobrança em silêncio; nas tarefas de LLM do Caveman e do Graphify,
  mantenha o Codex nativo, o modelo da sessão e o login do ChatGPT, passando o modelo quando a
  delegação aceitar.
- Nada de publicar, mandar mensagem, contratar serviço ou mexer em projeto como efeito colateral.
- Política administrativa e proteção do sistema não se contornam: registre e siga com o resto.
- Repetível: rodar de novo confere e corrige, sem duplicar instalação nem configuração.
- Confirme a origem oficial antes de instalar; nome parecido não basta. Sem suporte: registre,
  proponha alternativa e continue.

## Base obrigatória

Cada item fica instalado, atualizado e funcionando; constatar que existe não basta.

- Gerenciador de pacotes do sistema e pré-requisitos de certificados, download, extração e
  compilação.
- VS Code, com o terminal integrado enxergando as ferramentas e o comando `code` onde houver
  suporte.
- Git, GitHub CLI e os utilitários jq, fd e ripgrep (ou equivalente, com justificativa).
- Gerenciador de versões do Node (fnm, se compatível), Node LTS com npm, e pnpm.
- Docker com cliente, servidor e `docker compose`.
- Claude Code CLI e Codex CLI.
- RTK, ligado aos comandos que ele suporta.
- Extensões dos agentes: as do perfil `core` do toolkit (etapa 5).

## Etapas

Antes da etapa 2, leia em `references/sistemas.md` a seção do ambiente detectado (macOS, Linux,
WSL ou Windows nativo).

1. **Diagnóstico, sem mudar nada.** Levante sistema, versão, distribuição e arquitetura; se é
   nativo, WSL, VM, contêiner ou remoto; qual shell e terminal, o PATH, os arquivos que o shell
   carrega e o nível de privilégio; gerenciadores de runtimes e de pacotes; ferramentas globais por usuário, sistema
   e runtime; plugins, skills, MCPs, hooks e extensões de cada agente e editor; configurações
   globais e por projeto e qual prevalece; o que está ativo, desativado, duplicado, incompatível
   ou descontinuado; requisitos dos projetos relevantes. Anote de cada componente finalidade,
   versão, caminho, origem, forma de atualizar e integrações. Consulte o inventário de cada
   ecossistema (`brew list`, `npm ls -g`, `claude plugin list` e similares), não só o PATH.
   Symlink, referência compartilhada e cópia exigida por outro ambiente não são duplicata. Com
   manifesto de origem, inclua os itens dele; sem manifesto, avise que o que não foi identificado
   na máquina antiga não será reproduzido.
   Nas etapas seguintes: versão estável compatível, reaproveitar o que serve, manter o método de
   instalação existente, nunca a mesma ferramenta por dois gerenciadores, e confirmar versão,
   caminho e o executável que responde de fato.
2. **Backups, gerenciador de pacotes e pré-requisitos.**
3. **Editor, Git e utilitários.** PATH e inicialização vão nos arquivos certos do shell, para
   valer em sessão nova, no terminal do VS Code e nos shells não interativos que os agentes
   abrem. Permissão quebrada se corrige na causa, sem `chmod` amplo nem `sudo` por padrão.
4. **Node.** Gerenciador de versões, Node LTS e npm, pnpm pelo caminho que a documentação dele
   indica hoje. O LTS vira padrão fora dos projetos e a troca automática por projeto fica ativa
   onde houver suporte. Respeite `.node-version`, `.nvmrc`, `engines`, `packageManager`, lockfiles e
   o gerenciador escolhido por cada projeto; não altere dependências nem versões declaradas. Se
   requisitos conflitarem, explique como resolveu.
5. **Agentes e extensões.** Instale ou atualize Claude Code e Codex. Depois rode
   `bash "${CLAUDE_PLUGIN_ROOT}/scripts/install.sh" --check` e
   `bash "${CLAUDE_PLUGIN_ROOT}/scripts/install.sh" --profile core --yes`, que instalam no Claude
   Code harness-core, superpowers, aia-harness, caveman, ponytail e context7. O instalador
   não edita configuração; isso fica com você, abaixo. Ele pula o que já existe: atualizar plugins
   é da etapa 8 (`claude plugin update`). O que o `--check` apontar fora da base (uv,
   agent-browser) vira opção na etapa 10. Fora do Claude Code, use o `install.sh` da raiz do
   repositório do toolkit. Configurar um agente não configura o outro: no Codex, instale pelos mecanismos oficiais de cada projeto o
   que tiver suporte lá (Superpowers, Caveman, Ponytail, Context7 como MCP). Instale o RTK pela
   fonte oficial e integre-o sem aplicar wrapper ou hook duas vezes.
   Ajuste as preferências pelo mecanismo de cada plugin; se ele não tiver, use uma seção
   delimitada no arquivo de instruções do usuário de cada agente, sem tocar no resto:
   - Ponytail com intensidade `full` em programação, sem ceder em segurança, acessibilidade e
     requisitos explícitos;
   - Caveman respondendo curto em português, completo quando pedirem, e com redação normal em
     código, documentação e commits;
   - Context7 para documentação atual de bibliotecas, APIs e ferramentas, sem segredo nas
     consultas;
   - Superpowers carregado em cada agente compatível.
   Confira descoberta, carregamento e funcionamento nos caminhos documentados de cada cliente. Procure hooks repetidos, comando executado duas vezes e integrações concorrentes; não
   instale de novo skills que outra distribuição já traz. Atualizar algo desativado não autoriza
   ativá-lo (salvo a base). MCP remoto se testa pela conexão, não como pacote. Alteração local em
   plugin ou skill personalizada não se descarta para forçar atualização.
6. **Permissões.** As duas CLIs funcionam em terminal novo, com modelos, provedores, sessões e
   configurações preservados; em máquina nova, login pelo fluxo oficial. No Codex, acesso amplo,
   rede e sem aprovação de rotina pelo mecanismo oficial, persistente se houver. CLI, app de
   desktop, sistema e organização têm permissões separadas: confira cada uma e confirme em sessão
   nova, porque editar o arquivo não muda a sessão aberta. No sistema, confirme a identidade do
   app, abra a tela de permissão certa e oriente sobre elevação, senha, biometria ou reinício.
7. **Docker.** Versão para a arquitetura certa, virtualização e requisitos conferidos. Reaproveite
   instalação que funciona e não deixe dois motores concorrendo. Ajuste contexto, acesso do
   usuário e início automático quando suportado. Contêineres, imagens, volumes, redes e
   configurações ficam intactos. Avise intervenções e reinícios.
8. **Demais globais.** Fora da base, atualize também o que já existe: CLIs e pacotes globais,
   skills e plugins, MCPs instalados localmente, extensões do editor e o que os hooks chamam. Projetos e apps sem relação com
   desenvolvimento ficam de fora.
9. **Limpeza.** Antes de remover uma instalação, descubra qual está em uso e quem a referencia
   (PATH, shell, agentes, editores, hooks). Remova pelo gerenciador responsável, consolide a
   configuração necessária, elimine entradas repetidas, links quebrados e referências mortas, e
   limpe caches pelo comando oficial quando valer a pena. Idade ou semelhança não justificam
   remoção; versão exigida por projeto não é duplicata; arquivo de função desconhecida fica; nada
   de `prune` amplo no Docker. Teste depois de cada remoção; na dúvida, preserve e registre.
10. **Melhorias.** Com a base pronta, proponha poucas de alto impacto (terminal, Git, contexto dos
    agentes, automação de navegador, testes e qualidade de código, acessibilidade, ambientes
    reproduzíveis, diagnóstico e consumo). O Graphify entra aqui como opção. Para cada uma: o
    problema, ganho, compatibilidade, manutenção, sobreposição, custo e escopo. Prefira o que já
    existe ou é nativo. Instale só o que a pessoa escolher.
11. **Validação em sessão nova**, sem variáveis temporárias: VS Code, terminal integrado e `code`;
    Git, GitHub CLI e gerenciadores; Node padrão, npm e pnpm; HTTPS até o registro de pacotes;
    troca de versão num projeto e volta ao padrão; login das duas CLIs; RTK; Ponytail, Caveman e
    Superpowers carregados; Context7 e demais MCPs conectados; hooks sem repetição; persistência
    das configurações e permissões; nenhum conflito nem referência quebrada. Docker: `docker version`
    (cliente e servidor), `docker info`, `docker compose version`, `docker run --rm hello-world`
    e um Compose mínimo numa pasta temporária com `up -d`, serviço respondendo e `down`,
    removendo só o que o teste criou. Rode os diagnósticos oficiais e investigue avisos
    relevantes. Nenhuma chamada paga só para testar.

Erro de TLS em rede corporativa se resolve instalando o certificado da organização onde Git,
Node e npm o leem, nunca desligando a verificação.

## Entrega

Relatório em Markdown: ambiente identificado; checklist da base inteira; o que foi instalado,
atualizado ou reaproveitado, com versão anterior e final, origem, caminho e método; plugins,
skills, MCPs e hooks configurados; duplicatas e limpeza; configurações alteradas, backups e como
restaurar; cada teste com o resultado; o que ficou pendente, incompatível ou bloqueado; melhorias sugeridas.

Junto, um manifesto reutilizável do ambiente final (cada componente com fonte, versão ou
revisão, escopo e a configuração de que precisa), sem segredo nem dado privado, que permita reproduzir a máquina em
outro sistema. Salve os dois fora de projetos e diga onde.

Terminar as instalações não encerra a tarefa: só está pronto o que foi configurado e testado.
Deixe explícito o que ainda depende da pessoa.
