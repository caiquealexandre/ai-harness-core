#!/usr/bin/env bash
# Ponto de entrada do ai-harness-core. Delega ao instalador do plugin; sem checkout
# (por exemplo em `curl … | bash`), clona o repositório numa pasta temporária antes.
installer=plugins/harness-core/scripts/install.sh
# Só confia na cópia local quando este arquivo existe em disco. Rodando pela entrada padrão,
# BASH_SOURCE fica vazio e a pasta atual não é usada.
source_file=${BASH_SOURCE[0]:-}
if [ -n "$source_file" ] && [ -f "$source_file" ]; then
  base=$(cd "$(dirname "$source_file")" && pwd)
  if [ -f "$base/$installer" ]; then
    exec bash "$base/$installer" "$@"
  fi
fi
# A cópia temporária é removida também quando a instalação falha.
tmp=$(mktemp -d) || exit 1
trap 'rm -rf "$tmp"' EXIT
if ! git clone --depth 1 "${AHC_REPO_URL:-https://github.com/caiquealexandre/ai-harness-core.git}" "$tmp/repo"; then
  printf '! repositório: não foi possível clonar\n' >&2
  exit 1
fi
# A entrada padrão pode ser o próprio script (curl | bash): o instalador não deve lê-la.
bash "$tmp/repo/$installer" "$@" < /dev/null
