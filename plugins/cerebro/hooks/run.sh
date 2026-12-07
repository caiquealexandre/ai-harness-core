#!/bin/sh
# Lançador do plugin cerebro: ponto de entrada único de hooks, servidor MCP e setup.
# Uso: run.sh <start|guard|orient|session-end|setup|mcp> [args]
#
# O processo de um hook herda o PATH de quem abriu o Claude Code, e esse PATH nem
# sempre tem node ou uvx (app de desktop, gerenciador de versões carregado só no
# shell interativo). Aqui eles são procurados nos lugares comuns de instalação.
# Nos modos de hook o código de saída é sempre 0: um hook nunca trava a sessão.

mode=${1:-}
[ $# -gt 0 ] && shift
dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd) || exit 0

# Tudo entra no FIM do PATH: o que já está no PATH continua valendo.
add() {
  if [ -d "$1" ]; then PATH="$PATH:$1"; fi
}
if [ -d "$HOME/.nvm/versions/node" ]; then
  # Nomes como v20.1.0: ordena pelos três números, não pelo texto (v9 < v20).
  # shellcheck disable=SC2012
  newest=$(ls "$HOME/.nvm/versions/node" 2>/dev/null | sort -t. -k1.2,1n -k2,2n -k3,3n | tail -n 1)
  if [ -n "$newest" ]; then add "$HOME/.nvm/versions/node/$newest/bin"; fi
fi
add "$HOME/.volta/bin"
if [ -n "${FNM_DIR:-}" ]; then add "$FNM_DIR/aliases/default/bin"; fi
add "$HOME/.local/share/fnm/aliases/default/bin"
add "$HOME/Library/Application Support/fnm/aliases/default/bin"
add "$HOME/.asdf/shims"
add "$HOME/.local/share/mise/shims"
# CEREBRO_SYSTEM_PATH existe para os testes poderem simular uma máquina sem node.
system=${CEREBRO_SYSTEM_PATH-/opt/homebrew/bin:/usr/local/bin}
if [ -n "$system" ]; then PATH="$PATH:$system"; fi
add "$HOME/.local/bin"
add "$HOME/.cargo/bin"
export PATH

case $mode in
  start | guard | orient | session-end)
    if command -v node > /dev/null 2>&1; then
      if [ "$mode" = start ]; then
        # Um node antigo demais, ou um shim sem versão, falha sem dizer nada. No início
        # isso vira aviso; a saída só é repassada inteira, de um hook que terminou bem.
        if out=$(node "$dir/start.mjs"); then
          if [ -n "$out" ]; then printf '%s\n' "$out"; fi
        else
          printf '%s\n' '{"systemMessage":"cerebro: o Node.js encontrado não conseguiu rodar o plugin, que pede o Node 18 ou mais novo; o plugin está desligado nesta sessão (inclusive a guarda do vault)."}'
        fi
      else
        node "$dir/$mode.mjs"
      fi
    elif [ "$mode" = start ]; then
      printf '%s\n' '{"systemMessage":"cerebro: Node.js não encontrado; o plugin está desligado nesta sessão (inclusive a guarda do vault). Instale o Node 18 ou mais novo."}'
    fi
    exit 0
    ;;
  setup)
    if ! command -v node > /dev/null 2>&1; then
      echo 'cerebro: Node.js não encontrado. Instale o Node 18 ou mais novo.' >&2
      exit 1
    fi
    exec node "$dir/../scripts/setup.mjs" "$@"
    ;;
  mcp)
    vault=${OBSIDIAN_VAULT_PATH:-}
    # O Claude Code grava a opção como a pessoa digitou; quem expande o til é o lançador.
    case $vault in
      \~) vault=$HOME ;;
      \~/*) vault=$HOME/${vault#\~/} ;;
    esac
    if [ -z "$vault" ]; then
      echo 'cerebro: vault_path em branco. Rode /plugin configure cerebro@ai-harness-core.' >&2
      exit 1
    fi
    if [ ! -d "$vault" ]; then
      echo "cerebro: a pasta do vault não existe: $vault. Rode /cerebro:setup." >&2
      exit 1
    fi
    if ! command -v uvx > /dev/null 2>&1; then
      echo 'cerebro: uvx não encontrado. Instale o uv: https://docs.astral.sh/uv/getting-started/installation/' >&2
      exit 1
    fi
    OBSIDIAN_VAULT_PATH=$vault
    export OBSIDIAN_VAULT_PATH
    exec uvx --from 'git+https://github.com/Swapo-Finance/obsidian-mcp@e0be6a9c4e7eca658a66a4d7303fd67e52782a7e' obsidian-mcp
    ;;
  *)
    exit 0
    ;;
esac
