#!/usr/bin/env bash
# Roda todas as verificações do repositório.
# Uso: scripts/check.sh [--originals <pasta prompts/ do curso>]
set -u
cd "$(dirname "$0")/.." || exit 2

fail=0
run() {
  echo "== $*"
  "$@" || fail=1
}

if command -v claude >/dev/null 2>&1; then
  run claude plugin validate .
  run claude plugin validate plugins/harness-core
else
  echo "aviso: claude ausente, validação dos manifestos pulada"
fi

run python3 scripts/check_skills.py --self-test
run python3 scripts/check_skills.py "$@"

if [ -f tests/install_test.sh ]; then
  run bash tests/install_test.sh
fi

if command -v shellcheck >/dev/null 2>&1; then
  run shellcheck install.sh plugins/harness-core/scripts/install.sh scripts/check.sh tests/install_test.sh
else
  echo "aviso: shellcheck ausente, análise dos scripts pulada"
fi

if [ "$fail" -eq 0 ]; then echo "TUDO OK"; else echo "HÁ FALHAS"; fi
exit "$fail"
