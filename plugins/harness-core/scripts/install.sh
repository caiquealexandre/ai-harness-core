#!/usr/bin/env bash
# Instalador por perfis do ai-harness-core. Compatível com bash 3.2 (macOS).
# O script só chama `claude plugin`, `npx skills` e, com --with-prereqs, brew ou apt.
# Ele próprio nunca escreve em settings.json nem em CLAUDE.md.
base=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
profiles=${AHC_PROFILES_DIR:-$base/profiles}
prereqs_file=${AHC_PREREQS:-$base/prereqs.tsv}
skills_dir=${AHC_SKILLS_DIR:-$HOME/.claude/skills}
claude=${CLAUDE_BIN:-claude}
npx=${NPX_BIN:-npx}
tty=${AHC_TTY:-/dev/tty}
# Versão fixada do CLI `skills`: npx não executa o que for publicado depois sem revisão.
skills_cli=skills@1.9.1
dry=0
yes=0
check=0
prereqs=0
list=0
selection=
installed=0
skipped=0
failed=0
prereq_installed=0
entries=()

help() {
  printf '%s\n' 'Uso: install.sh [opções]' \
    '  (sem opções)        Menu interativo' \
    '  --check             Conferir pré-requisitos e mostrar como instalar o que falta' \
    '  --profile <a,b|all> Instalar os perfis indicados' \
    '  --with-prereqs      Instalar também os pré-requisitos ausentes (Homebrew ou apt)' \
    '  --dry-run           Mostrar os comandos sem executar' \
    '  --yes               Não pedir confirmação' \
    '  --list              Listar os perfis' \
    '  -h, --help          Mostrar esta ajuda'
}
usage_error() { printf '! uso: %s\n' "$1" >&2; exit 2; }
has_tty() { { : < "$tty"; } 2>/dev/null; }
confirm() {
  [ "$yes" = 1 ] && return 0
  local answer
  has_tty || return 1
  printf '%s [s/N] ' "$1" > "$tty"
  read -r answer < "$tty" || return 1
  case "$answer" in s|S|sim|Sim|SIM) return 0 ;; esac
  return 1
}
list_profiles() {
  local file
  for file in "$profiles"/*.txt; do
    [ -f "$file" ] || continue
    file=${file##*/}
    printf '%s\n' "${file%.txt}"
  done
}

if [ "$#" = 0 ]; then
  if ! has_tty; then help; exit 2; fi
  printf '%s\n' 'ai-harness-core' \
    '1) conferir pré-requisitos' \
    '2) instalar o perfil core' \
    '3) escolher perfis' \
    '4) instalar tudo (todos os perfis + pré-requisitos)' \
    '5) sair' > "$tty"
  printf 'Opção: ' > "$tty"
  read -r choice < "$tty"
  case "$choice" in
    1) check=1 ;;
    2) selection=core ;;
    3)
      list_profiles > "$tty"
      printf 'Perfis separados por vírgula: ' > "$tty"
      read -r selection < "$tty"
      [ -n "$selection" ] || usage_error 'nenhum perfil selecionado' ;;
    4) selection=all; prereqs=1 ;;
    5) exit 0 ;;
    *) usage_error 'opção inválida' ;;
  esac
fi
while [ "$#" -gt 0 ]; do
  case "$1" in
    --check) check=1 ;;
    --profile)
      [ "$#" -ge 2 ] && [ -n "$2" ] || usage_error '--profile exige um valor'
      selection=${selection:+$selection,}$2; shift ;;
    --with-prereqs) prereqs=1 ;;
    --dry-run) dry=1 ;;
    --yes) yes=1 ;;
    --list) list=1 ;;
    -h|--help) help; exit 0 ;;
    *) usage_error "opção desconhecida: $1" ;;
  esac
  shift
done
[ "$list" = 0 ] || { list_profiles; exit 0; }
if [ -z "$selection" ] && [ "$check" = 0 ] && [ "$prereqs" = 0 ]; then
  usage_error 'selecione um perfil ou uma operação'
fi

files=()
if [ -n "$selection" ]; then
  case "$selection" in ,*|*,|*,,*) usage_error "perfil desconhecido: $selection" ;; esac
  IFS=',' read -r -a names <<< "$selection"
  for name in "${names[@]}"; do
    if [ "$name" = all ]; then
      for file in "$profiles"/*.txt; do [ ! -f "$file" ] || files+=("$file"); done
    else
      [[ "$name" =~ ^[a-zA-Z0-9_-]+$ ]] && [ -f "$profiles/$name.txt" ] || usage_error "perfil desconhecido: $name"
      files+=("$profiles/$name.txt")
    fi
  done
fi

# Valida todos os arquivos antes de qualquer efeito externo; linhas repetidas entram uma vez.
# Os valores aceitos são restritos a [A-Za-z0-9_.@/-], então nada do perfil vira código de shell.
for file in "${files[@]}"; do
  number=0
  while IFS= read -r line || [ -n "$line" ]; do
    number=$((number + 1))
    line=${line%$'\r'}
    read -r kind first second extra <<< "$line"
    case "$kind" in ''|'#'*) continue ;; esac
    valid=0
    case "$kind" in
      marketplace|skill)
        if [ -z "$extra" ]; then
          if [ "$kind" = marketplace ]; then value=$first; repo=$second; else value=$second; repo=$first; fi
          [[ "$value" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] && [[ "$repo" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*/[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] && valid=1
        fi ;;
      plugin)
        [ -z "$second$extra" ] && [[ "$first" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]*@[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] && valid=1 ;;
    esac
    [ "$valid" = 1 ] || usage_error "$file:$number: linha de perfil inválida"
    entry="$kind $first${second:+ $second}"
    duplicate=0
    for existing in "${entries[@]}"; do [ "$existing" != "$entry" ] || duplicate=1; done
    [ "$duplicate" = 1 ] || entries+=("$entry")
  done < "$file"
done

failure() { printf '! %s: %s\n' "$1" "$2"; failed=$((failed + 1)); }
# run_command <item> <texto exibido> <comando...>
run_command() {
  local item=$1 display=$2
  shift 2
  printf '+ %s\n' "$display"
  [ "$dry" = 0 ] || return 0
  if "$@"; then installed=$((installed + 1)); else failure "$item" 'comando falhou'; fi
}
# Comando que este script pode executar: só Homebrew ou apt. Vazio quando nenhum serve.
install_command() {
  local brew_arg=$1 apt_arg=$2 sudo=
  if command -v brew >/dev/null 2>&1 && [ "$brew_arg" != - ]; then
    printf 'brew install %s' "$brew_arg"
  elif command -v apt-get >/dev/null 2>&1 && [ "$apt_arg" != - ]; then
    [ "$(id -u)" = 0 ] || sudo='sudo '
    printf '%sapt-get update -qq && %sapt-get install -y %s' "$sudo" "$sudo" "$apt_arg"
  fi
}
# Orientação para instalar à mão, quando brew e apt não servem.
manual_hint() {
  local npm_arg=$1 official=$2
  if [ "$npm_arg" != - ]; then
    printf '%s, ou npm install -g %s' "$official" "$npm_arg"
  else
    printf '%s' "$official"
  fi
}

if [ "$check" = 1 ] || [ "$prereqs" = 1 ]; then
  # A tabela é lida pelo descritor 3: um instalador que leia a entrada padrão não consome as linhas seguintes.
  while IFS=$'\t' read -r name level brew_arg apt_arg npm_arg official after <&3 || [ -n "$name" ]; do
    official=${official%$'\r'}
    after=${after%$'\r'}
    [ -n "$name" ] && [ "$name" != nome ] || continue
    # Passo que a própria ferramenta pede depois de instalada. O script só avisa, nunca executa.
    [ "$after" != - ] || after=
    binary=$name
    [ "$name" != claude ] || binary=$claude
    if command -v "$binary" >/dev/null 2>&1; then
      printf '= %s (já instalado)\n' "$name"; skipped=$((skipped + 1)); continue
    fi
    command_line=$(install_command "$brew_arg" "$apt_arg")
    hint=${command_line:-$(manual_hint "$npm_arg" "$official")}${after:+; depois rode: $after}
    if [ "$prereqs" = 0 ]; then
      printf '! %s: ausente (%s). Para instalar: %s\n' "$name" "$level" "$hint"
    elif [ -z "$command_line" ]; then
      printf '! %s: pendente (%s). Instale à mão: %s\n' "$name" "$level" "$hint"
    elif [ "$dry" = 0 ] && ! confirm "Instalar $name com \"$command_line\"?"; then
      printf '! %s: não instalado (%s). Comando: %s\n' "$name" "$level" "$hint"
    else
      before=$installed
      run_command "$name" "$command_line" bash -o pipefail -c "$command_line"
      prereq_installed=$((prereq_installed + installed - before))
      if [ -n "$after" ] && { [ "$dry" = 1 ] || [ "$installed" -gt "$before" ]; }; then
        printf '! %s: falta um passo, rode: %s\n' "$name" "$after"
      fi
      continue
    fi
    # Chegou aqui sem instalar: obrigatório ausente conta como falha.
    [ "$level" != obrigatorio ] || failed=$((failed + 1))
  done 3< "$prereqs_file"
  hash -r
fi

# state_has <json> <chave> <valor>: o JSON do claude traz "chave": "valor".
state_has() { printf '%s' "$1" | grep -Fq -e "\"$2\": \"$3\"" -e "\"$2\":\"$3\""; }

if [ "${#entries[@]}" -gt 0 ] && [ "$dry" = 0 ]; then
  if ! command -v "$claude" >/dev/null 2>&1; then
    printf '! claude: não encontrado. Instale o Claude Code, abra um terminal novo e rode de novo (--check mostra como)\n'
    exit 1
  fi
  if [ "$yes" = 0 ]; then
    has_tty || usage_error 'sem terminal para confirmar; use --yes'
    {
      printf 'Itens dos perfis selecionados (%s):\n' "${#entries[@]}"
      for entry in "${entries[@]}"; do printf '  %s\n' "$entry"; done
    } > "$tty"
    if ! confirm 'Instalar o que ainda não estiver instalado?'; then
      printf 'Perfis não instalados (recusado).\n'
      entries=()
    fi
  fi
fi

market_state=
plugin_state=
market_loaded=0
plugin_loaded=0
for entry in "${entries[@]}"; do
  read -r kind first second <<< "$entry"
  case "$kind" in
    marketplace)
      if [ "$dry" = 0 ]; then
        if [ "$market_loaded" = 0 ]; then
          market_state=$("$claude" plugin marketplace list --json) || failure marketplaces 'não foi possível consultar o estado'
          market_loaded=1
        fi
        if state_has "$market_state" name "$first"; then printf '= %s (já instalado)\n' "$first"; skipped=$((skipped + 1)); continue; fi
      fi
      run_command "$first" "claude plugin marketplace add $second" "$claude" plugin marketplace add "$second" ;;
    plugin)
      if [ "$dry" = 0 ]; then
        if [ "$plugin_loaded" = 0 ]; then
          plugin_state=$("$claude" plugin list --json) || failure plugins 'não foi possível consultar o estado'
          plugin_loaded=1
        fi
        if state_has "$plugin_state" id "$first"; then printf '= %s (já instalado)\n' "$first"; skipped=$((skipped + 1)); continue; fi
      fi
      run_command "$first" "claude plugin install $first --scope user" "$claude" plugin install "$first" --scope user ;;
    skill)
      if [ "$dry" = 0 ]; then
        if [ -e "$skills_dir/$second/SKILL.md" ]; then printf '= %s (já instalado)\n' "$second"; skipped=$((skipped + 1)); continue; fi
        if ! command -v "$npx" >/dev/null 2>&1; then
          failure "$second" 'npx ausente; instale Node.js para instalar skills'; continue
        fi
      fi
      run_command "$second" "npx -y $skills_cli add $first --skill $second -g -a claude-code -y" "$npx" -y "$skills_cli" add "$first" --skill "$second" -g -a claude-code -y ;;
  esac
done

printf 'Instalados: %s · Pulados: %s · Falhas: %s\n' "$installed" "$skipped" "$failed"
if [ "$((installed - prereq_installed))" -gt 0 ] && [ "$dry" = 0 ]; then
  printf 'Abra uma sessão nova do Claude Code para os plugins carregarem.\n'
fi
[ "$failed" = 0 ]
