# Detalhes por ambiente

Leia só a seção do ambiente detectado.

## macOS

- Command Line Tools da Apple antes do Homebrew; o instalador abre uma janela que a pessoa confirma.
- Homebrew fica em `/opt/homebrew` no Apple Silicon e em `/usr/local` no Intel. `brew shellenv`
  vai no `~/.zprofile`, para valer também em shell de login não interativo.
- Docker Desktop na versão da arquitetura certa. Se já houver Colima ou OrbStack funcionando,
  reaproveite e não instale um segundo motor; confira `docker context ls`.
- Acesso Total ao Disco e Acessibilidade: abra a tela em Ajustes do Sistema e diga qual app marcar.
- Diagnóstico: `brew doctor`.

## Linux

- Gerenciador da distribuição (apt, dnf, pacman) e os pacotes de compilação e certificados.
- Docker Engine e o plugin Compose pelo repositório oficial da Docker para a distribuição.
  `systemctl enable --now docker`. Entrar no grupo `docker` equivale a acesso de root: explique e
  ofereça o modo rootless; a mudança de grupo só vale num login novo.
- VS Code pelo repositório ou pacote oficial da Microsoft.

## WSL

- Ferramentas e repositórios ficam dentro da distribuição (`~`), não em `/mnt/c`, por desempenho.
- O PATH do Windows é anexado por padrão: confira com `which node` que o binário é o do Linux.
  Não misture executáveis nem dependências entre os dois lados.
- VS Code instalado no Windows com a extensão WSL; `code .` funciona de dentro da distribuição.
- Docker: Docker Desktop com integração WSL ligada para a distribuição, ou Engine dentro dela.
  Um ou outro.

## Windows nativo

- Use o gerenciador já presente (winget, Scoop ou Chocolatey); sem nenhum, winget.
- Variáveis do fnm e do PATH vão no perfil do PowerShell. Mudança de política de execução, se
  precisar, só no escopo `CurrentUser`.
- Docker Desktop usa o backend WSL 2: exige virtualização ligada no firmware e `wsl --install`,
  que pede reinício.
- O instalador do toolkit precisa de bash. Sem ele, peça à pessoa que digite
  `/harness-core:setup core` (só ela consegue chamar essa skill), que executa os comandos
  `claude plugin` um a um a partir dos mesmos perfis; depois retome a etapa 5.
