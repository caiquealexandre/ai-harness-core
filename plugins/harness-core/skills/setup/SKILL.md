---
name: setup
description: Instala os perfis do ai-harness-core (plugins e skills de terceiros) e, se a pessoa quiser, aplica os modelos de CLAUDE.md e settings.json. Use só quando a pessoa pedir explicitamente.
argument-hint: "[perfis separados por vírgula, ex.: core,review]"
disable-model-invocation: true
metadata:
  internal: true
---

# Setup do ai-harness-core

Arquivos do plugin:

- Perfis: `${CLAUDE_PLUGIN_ROOT}/profiles/*.txt` (a primeira linha comentada diz para que serve cada um)
- Pré-requisitos: `${CLAUDE_PLUGIN_ROOT}/prereqs.tsv`
- Instalador: `${CLAUDE_PLUGIN_ROOT}/scripts/install.sh`
- Modelos: `${CLAUDE_PLUGIN_ROOT}/templates/`

## 1. Escolher os perfis

Se a chamada trouxe nomes de perfis, use-os. Senão, liste os perfis disponíveis com uma
linha cada e pergunte quais instalar, sugerindo `core`. Antes de executar, mostre o que os
perfis escolhidos instalam.

## 2. Conferir pré-requisitos

- macOS, Linux ou WSL: `bash "${CLAUDE_PLUGIN_ROOT}/scripts/install.sh" --check`
- Windows nativo: confira cada linha de `prereqs.tsv` com `Get-Command <nome>`.

Informe o que falta, como instalar cada item e o passo da coluna `depois` de `prereqs.tsv`,
quando houver: o script só avisa desse passo, e você o roda só se a pessoa pedir. Instale
pré-requisito só se a pessoa pedir.
A confirmação do script exige um terminal de verdade, que você não tem aqui: pergunte no chat
quais itens instalar e então rode `--with-prereqs --yes`, que usa Homebrew ou apt. O que não
existir neles fica pendente, com o comando oficial para a pessoa rodar.

## 3. Instalar

- macOS, Linux ou WSL: `bash "${CLAUDE_PLUGIN_ROOT}/scripts/install.sh" --profile <lista> --yes`
- Windows nativo, sem bash: para cada linha dos perfis escolhidos, na ordem do arquivo:
  - `marketplace <nome> <repo>` → `claude plugin marketplace add <repo>`, pulando se `<nome>`
    já aparece em `claude plugin marketplace list`
  - `plugin <id>` → `claude plugin install <id> --scope user`, pulando se já aparece em
    `claude plugin list`
  - `skill <repo> <nome>` → `npx -y skills@1.9.1 add <repo> --skill <nome> -g -a claude-code -y`,
    pulando se `~/.claude/skills/<nome>/SKILL.md` já existe

Uma falha não interrompe os demais itens. Não edite `settings.json` nem `CLAUDE.md` nesta
etapa; o próprio `claude plugin install` registra o plugin em `enabledPlugins`.

## 4. Modelos (só se a pessoa quiser)

Pergunte antes. Os modelos são mesclados no escopo de usuário, nunca substituem o arquivo:

- `~/.claude/settings.json` ← `templates/settings.json`: mexa só na chave `permissions`.
  Acrescente a `deny` os itens que faltam; defina `defaultMode` apenas se estiver ausente.
  Não toque em `enabledPlugins`, `hooks`, `env` nem em outra chave, e nunca grave
  `bypassPermissions`.
- `~/.claude/CLAUDE.md` ← `templates/CLAUDE.md`: ofereça só se o plugin `codex` estiver
  instalado, porque o modelo trata da delegação ao Codex. Acrescente o bloco ao fim do
  arquivo; se os marcadores `ai-harness-core:início` e `ai-harness-core:fim` já existem,
  troque apenas o que está entre eles.

Para cada arquivo: faça uma cópia `<arquivo>.bak-<AAAAMMDD-HHMM>`, mostre o diff e grave só
depois da aprovação. Avise que as regras de `deny` para Bash são uma barreira de conveniência,
não de segurança.

## 5. Relatar

Liste o que foi instalado, pulado e o que falhou (com o erro), além dos pré-requisitos
pendentes. Avise que plugins novos só carregam em uma sessão nova ou depois de `/reload-plugins`.
