#!/bin/sh
# Testes do lançador hooks/run.sh, com node e uvx falsos.
# Uso: sh plugins/cerebro/tests/run_test.sh
#
# SC2016: os corpos dos programas falsos levam $VAR entre aspas simples de propósito,
# para a variável ser lida quando o programa falso rodar.
# SC2317 e SC2329: as funções tN são chamadas pelo nome guardado em variável.
# shellcheck disable=SC2016,SC2317,SC2329
set -u
ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
RUN="$ROOT/hooks/run.sh"
REF='git+https://github.com/Swapo-Finance/obsidian-mcp@e0be6a9c4e7eca658a66a4d7303fd67e52782a7e'
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
SH=$(command -v sh)
ENV=$(command -v env)

# PATH mínimo: só o que o lançador usa, para o node e o uvx reais não entrarem no teste.
mkdir -p "$TMP/bin"
for tool in ls sort tail dirname cat; do
  ln -s "$(command -v "$tool")" "$TMP/bin/$tool"
done

n=0
fresh() { # nova HOME ($H) e nova pasta no começo do PATH ($X)
  n=$((n + 1))
  H="$TMP/home$n"
  X="$TMP/extra$n"
  mkdir -p "$H" "$X"
}
fake() { # fake <arquivo> <corpo sh>
  mkdir -p "$(dirname "$1")"
  printf '#!/bin/sh\n%s\n' "$2" > "$1"
  chmod +x "$1"
}
launch() { # launch [VAR=valor...] <comando...>; deixa stdout, stderr e $status
  "$ENV" -i HOME="$H" PATH="$X:$TMP/bin" CEREBRO_SYSTEM_PATH= "$@" > "$TMP/out" 2> "$TMP/err"
  status=$?
}

t1() { # nvm: vence a versão mais alta, em ordem numérica
  fresh
  fake "$H/.nvm/versions/node/v9.11.2/bin/node" 'echo "v9.11.2 $*"'
  fake "$H/.nvm/versions/node/v20.1.0/bin/node" 'echo "v20.1.0 $*"'
  launch "$SH" "$RUN" start
  [ "$status" = 0 ] && [ "$(cat "$TMP/out")" = "v20.1.0 $ROOT/hooks/start.mjs" ]
}
t2() { # o que já está no PATH vence
  fresh
  fake "$X/node" 'echo "path $*"'
  fake "$H/.nvm/versions/node/v20.1.0/bin/node" 'echo "nvm $*"'
  launch "$SH" "$RUN" start
  [ "$status" = 0 ] && [ "$(cat "$TMP/out")" = "path $ROOT/hooks/start.mjs" ]
}
t3() { # sem node, o início avisa em uma linha
  fresh
  launch "$SH" "$RUN" start
  [ "$status" = 0 ] && grep -q '^{"systemMessage":"cerebro: .*Node.*"}$' "$TMP/out" &&
    [ "$(wc -l < "$TMP/out")" -eq 1 ]
}
t4() { # sem node, os outros modos saem em silêncio
  fresh
  for mode in guard orient session-end; do
    launch "$SH" "$RUN" "$mode"
    [ "$status" = 0 ] && [ ! -s "$TMP/out" ] || return 1
  done
}
t5() { # hook que falha não devolve erro
  fresh
  fake "$X/node" 'exit 3'
  launch "$SH" "$RUN" guard
  [ "$status" = 0 ]
}
t6() { # mcp: expande o til, aceita espaço e usa a referência fixada
  fresh
  mkdir -p "$H/meu vault"
  fake "$X/uvx" 'echo "$OBSIDIAN_VAULT_PATH|$*"'
  launch OBSIDIAN_VAULT_PATH='~/meu vault' "$SH" "$RUN" mcp
  [ "$status" = 0 ] && [ "$(cat "$TMP/out")" = "$H/meu vault|--from $REF obsidian-mcp" ]
}
t7() { # mcp sem a pasta do vault
  fresh
  fake "$X/uvx" 'echo nao-deveria-rodar'
  launch OBSIDIAN_VAULT_PATH="$H/nao-existe" "$SH" "$RUN" mcp
  [ "$status" = 1 ] && [ ! -s "$TMP/out" ] && grep -q "$H/nao-existe" "$TMP/err"
}
t8() { # mcp sem uvx
  fresh
  mkdir -p "$H/vault"
  launch OBSIDIAN_VAULT_PATH="$H/vault" "$SH" "$RUN" mcp
  [ "$status" = 1 ] && grep -q 'uv' "$TMP/err"
}
t9() { # a entrada padrão chega ao hook
  fresh
  fake "$X/node" 'cat'
  printf '{"a":1}' > "$TMP/in"
  launch "$SH" "$RUN" guard < "$TMP/in"
  [ "$status" = 0 ] && [ "$(cat "$TMP/out")" = '{"a":1}' ]
}
t10() { # modo desconhecido
  fresh
  fake "$X/node" 'echo nao-deveria-rodar'
  launch "$SH" "$RUN" qualquer
  [ "$status" = 0 ] && [ ! -s "$TMP/out" ]
}
t11() { # setup repassa os argumentos; sem node falha com mensagem
  fresh
  launch "$SH" "$RUN" setup "$H/meu vault"
  [ "$status" = 1 ] && grep -q 'Node' "$TMP/err" || return 1
  fake "$X/node" 'echo "$1|$2"'
  launch "$SH" "$RUN" setup "$H/meu vault"
  [ "$status" = 0 ] && [ "$(cat "$TMP/out")" = "$ROOT/hooks/../scripts/setup.mjs|$H/meu vault" ]
}

t12() { # node que não consegue rodar o hook (antigo demais, quebrado): o início avisa
  fresh
  fake "$X/node" 'echo "SyntaxError: Unexpected token" >&2; exit 1'
  launch "$SH" "$RUN" start
  [ "$status" = 0 ] && grep -q '^{"systemMessage":"cerebro: .*Node 18.*"}$' "$TMP/out" &&
    [ "$(wc -l < "$TMP/out")" -eq 1 ]
}
t13() { # saída parcial de um hook que falhou não vaza junto do aviso
  fresh
  fake "$X/node" 'echo "{\"meia\":"; exit 1'
  launch "$SH" "$RUN" start
  [ "$status" = 0 ] && [ "$(wc -l < "$TMP/out")" -eq 1 ] && grep -q '^{"systemMessage"' "$TMP/out"
}

fail=0
for t in t1 t2 t3 t4 t5 t6 t7 t8 t9 t10 t11 t12 t13; do
  if "$t"; then
    printf 'ok %s\n' "$t"
  else
    printf 'FALHOU %s\n' "$t"
    fail=1
  fi
done
exit "$fail"
