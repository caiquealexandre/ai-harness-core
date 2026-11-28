#!/usr/bin/env bash
set -u
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/bin" "$TMP/profiles"
export CALL_LOG="$TMP/calls"
export CLAUDE_BIN="$TMP/bin/claude" NPX_BIN="$TMP/bin/npx"
# Pasta de skills vazia: os testes não dependem do que está instalado na máquina.
export AHC_SKILLS_DIR="$TMP/skills"
cat > "$CLAUDE_BIN" <<'FAKE'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$CALL_LOG"
case "$*" in
  'plugin marketplace list --json') printf '[]\n' ;;
  'plugin list --json') printf '[{"id":"superpowers@claude-plugins-official"}]\n' ;;
  'plugin install caveman@caveman --scope user') [ "${FAIL_CAVEMAN:-0}" != 1 ] ;;
esac
FAKE
cat > "$NPX_BIN" <<'FAKE'
#!/usr/bin/env bash
printf 'npx %s\n' "$*" >> "$CALL_LOG"
FAKE
chmod +x "$CLAUDE_BIN" "$NPX_BIN"
run() {
  : > "$CALL_LOG"
  bash "$ROOT/install.sh" "$@" > "$TMP/out" 2>&1
  status=$?
}
t1() {
  run --dry-run --profile core --yes
  [ "$status" = 0 ] && [ "$(grep -c '^+ claude plugin marketplace add ' "$TMP/out")" = 5 ] &&
    [ "$(grep -c '^+ claude plugin install ' "$TMP/out")" = 6 ] && [ ! -s "$CALL_LOG" ]
}
t2() {
  run --profile nao-existe
  [ "$status" = 2 ] && grep -q nao-existe "$TMP/out"
}
t3() {
  run --profile core --yes
  [ "$status" = 0 ] && grep -q '^= superpowers@claude-plugins-official (já instalado)' "$TMP/out" &&
    ! grep -q 'plugin install superpowers' "$CALL_LOG"
}
t4() {
  FAIL_CAVEMAN=1 run --profile core --yes
  [ "$status" = 1 ] && grep -q 'Falhas: 1$' "$TMP/out" || return 1
  for id in harness-core@ai-harness-core context7@claude-plugins-official aia-harness@leandro-plugins-registry ponytail@ponytail; do
    grep -q "plugin install $id --scope user" "$CALL_LOG" || return 1
  done
}
t5() {
  printf 'marketplace exemplo dono/repo\nplugin exemplo@exemplo\nskill dono/skills exemplo\n' > "$TMP/profiles/limpo.txt"
  printf '# comentário\r\n\r\n  marketplace   exemplo dono/repo  \r\n plugin exemplo@exemplo \r\n skill dono/skills exemplo \r\n' > "$TMP/profiles/crlf.txt"
  AHC_PROFILES_DIR="$TMP/profiles" run --dry-run --profile limpo --yes
  [ "$status" = 0 ] || return 1
  grep '^+ ' "$TMP/out" > "$TMP/clean"
  AHC_PROFILES_DIR="$TMP/profiles" run --dry-run --profile crlf --yes
  [ "$status" = 0 ] || return 1
  grep '^+ ' "$TMP/out" > "$TMP/crlf"
  cmp -s "$TMP/clean" "$TMP/crlf"
}
t6() {
  printf '# comentário\nplugin semarroba\n' > "$TMP/profiles/invalido.txt"
  AHC_PROFILES_DIR="$TMP/profiles" run --profile invalido --yes
  [ "$status" = 2 ] && grep -Fq 'invalido.txt:2:' "$TMP/out" && [ ! -s "$CALL_LOG" ]
}
t7() {
  CLAUDE_BIN="$TMP/inexistente" run --check
  [ "$status" = 1 ] && grep -q claude "$TMP/out"
}
t8() {
  [ -f "$ROOT/install.sh" ] || return 1
  mkdir -p "$TMP/repo/plugins/harness-core" "$TMP/fora"
  cp "$ROOT/install.sh" "$TMP/fora/install.sh"
  cp -R "$ROOT/plugins/harness-core/scripts" "$ROOT/plugins/harness-core/profiles" "$TMP/repo/plugins/harness-core/" || return 1
  cp "$ROOT/plugins/harness-core/prereqs.tsv" "$TMP/repo/plugins/harness-core/" || return 1
  (
    cd "$TMP/repo" || exit 1
    git init -q || exit 1
    git ls-files --others -z | git update-index --add -z --stdin || exit 1
    tree=$(git write-tree) || exit 1
    commit=$(printf 'fixture\n' | git -c user.name=Teste -c user.email=teste@example.invalid commit-tree "$tree") || exit 1
    git update-ref HEAD "$commit"
  ) || return 1
  AHC_REPO_URL="file://$TMP/repo" bash "$TMP/fora/install.sh" --list < /dev/null > "$TMP/out" 2>&1
  [ "$?" = 0 ] && grep -qx core "$TMP/out"
}
t9() {
  run --dry-run --profile all --yes
  [ "$status" = 0 ] && [ ! -s "$CALL_LOG" ] || return 1
  count=0
  for profile in "$ROOT"/plugins/harness-core/profiles/*.txt; do
    id=$(awk '$1 == "plugin" {print $2; exit}' "$profile")
    [ -n "$id" ] && grep -Fq "+ claude plugin install $id --scope user" "$TMP/out" || return 1
    count=$((count + 1))
  done
  [ "$count" = 11 ] && [ "$(grep -c '^+ claude plugin marketplace add anthropics/claude-plugins-official$' "$TMP/out")" = 1 ]
}
t10() {
  NPX_BIN="$TMP/inexistente" run --profile extras --yes
  [ "$status" = 1 ] && grep -q 'plugin install marketing-skills@marketingskills' "$CALL_LOG" &&
    grep -q Node "$TMP/out" && grep -q 'Falhas: 2$' "$TMP/out"
}
t11() {
  # Sem o claude, instalar perfil aborta com uma mensagem só, não uma cascata.
  CLAUDE_BIN="$TMP/inexistente" run --profile core --yes
  [ "$status" = 1 ] && [ "$(grep -c '^! ' "$TMP/out")" = 1 ] && grep -q 'claude: não encontrado' "$TMP/out"
}
t12() {
  # --check diz como instalar o que falta.
  CLAUDE_BIN="$TMP/inexistente" run --check
  grep '^! claude: ausente (obrigatorio)' "$TMP/out" | grep -Eq 'claude-code|claude\.ai/install\.sh'
}
t13() {
  # Sem terminal e sem --yes, nada é instalado e o erro diz o que fazer.
  AHC_TTY="$TMP/sem-tty" run --profile core
  [ "$status" = 2 ] && grep -q -- '--yes' "$TMP/out" && ! grep -q 'plugin install' "$CALL_LOG"
}
t14() {
  # Estado em JSON formatado ("id": "x") também é reconhecido.
  cat > "$TMP/bin/claude-pretty" <<'FAKE'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$CALL_LOG"
case "$*" in
  'plugin marketplace list --json') printf '[\n  {\n    "name": "caveman",\n    "repo": "JuliusBrussee/caveman"\n  }\n]\n' ;;
  'plugin list --json') printf '[\n  {\n    "id": "caveman@caveman",\n    "scope": "user"\n  }\n]\n' ;;
esac
FAKE
  chmod +x "$TMP/bin/claude-pretty"
  CLAUDE_BIN="$TMP/bin/claude-pretty" run --profile core --yes
  [ "$status" = 0 ] && grep -q '^= caveman (já instalado)' "$TMP/out" &&
    grep -q '^= caveman@caveman (já instalado)' "$TMP/out" &&
    ! grep -q 'marketplace add JuliusBrussee/caveman' "$CALL_LOG" && grep -q 'Pulados: 2' "$TMP/out"
}
t15() {
  # Skill já presente é pulada, sem chamar o npx.
  mkdir -p "$TMP/skills/find-skills" && : > "$TMP/skills/find-skills/SKILL.md"
  run --profile extras --yes
  rm -rf "$TMP/skills/find-skills"
  [ "$status" = 0 ] && grep -q '^= find-skills (já instalado)' "$TMP/out" &&
    ! grep -q 'find-skills' "$CALL_LOG" && grep -q 'skills@.* add Agents365-ai/drawio-skill' "$CALL_LOG"
}
# Pré-requisitos falsos e um `brew` falso que lê a entrada padrão, como um instalador real pode fazer.
prereq_fixture() {
  mkdir -p "$TMP/pbin"
  cat > "$TMP/pbin/brew" <<'FAKE'
#!/bin/bash
printf 'brew %s\n' "$*" >> "$CALL_LOG"
cat > /dev/null
FAKE
  chmod +x "$TMP/pbin/brew"
  printf 'nome\tnivel\tbrew\tapt\tnpm\toficial\n' > "$TMP/prereqs.tsv"
  printf 'ahc-falso-um\trecomendado\tum\t-\t-\thttps://example.invalid\n' >> "$TMP/prereqs.tsv"
  printf 'ahc-falso-dois\tobrigatorio\tdois\t-\t-\thttps://example.invalid\n' >> "$TMP/prereqs.tsv"
  printf 'ahc-falso-tres\trecomendado\t-\t-\tpacote-npm\thttps://example.invalid\n' >> "$TMP/prereqs.tsv"
  : > "$CALL_LOG"
}
run_prereqs() {
  PATH="$TMP/pbin:/usr/bin:/bin" AHC_PREREQS="$TMP/prereqs.tsv" bash "$ROOT/install.sh" "$@" < /dev/null > "$TMP/out" 2>&1
  status=$?
}
t16() {
  # Todos os ausentes são instalados, mesmo com instalador que lê a entrada padrão;
  # sem brew nem apt aplicável, o item fica pendente e nada roda por npm.
  prereq_fixture
  run_prereqs --with-prereqs --yes
  [ "$status" = 0 ] && grep -q '^brew install um$' "$CALL_LOG" && grep -q '^brew install dois$' "$CALL_LOG" &&
    grep -q 'ahc-falso-tres: pendente' "$TMP/out" && grep -q 'npm install -g pacote-npm' "$TMP/out" &&
    [ "$(wc -l < "$CALL_LOG" | tr -d ' ')" = 2 ]
}
t17() {
  # --dry-run com --with-prereqs não executa nada.
  prereq_fixture
  run_prereqs --with-prereqs --dry-run
  [ "$status" = 0 ] && [ ! -s "$CALL_LOG" ] && [ "$(grep -c '^+ brew install ' "$TMP/out")" = 2 ]
}
t18() {
  # Confirmação recusada: nada é instalado e o obrigatório ausente vira falha.
  prereq_fixture
  printf 'n\n' > "$TMP/tty-nao"
  AHC_TTY="$TMP/tty-nao" run_prereqs --with-prereqs
  [ "$status" = 1 ] && [ ! -s "$CALL_LOG" ] && grep -q 'ahc-falso-dois: não instalado' "$TMP/out"
}
t19() {
  # Modo `curl … | bash -s`: script lido da entrada padrão, fora de um checkout.
  # Uma cópia local na pasta atual não pode ser executada no lugar do repositório clonado.
  [ -d "$TMP/repo/.git" ] || return 1
  mkdir -p "$TMP/vazio/plugins/harness-core/scripts"
  printf '#!/bin/bash\necho COPIA-LOCAL\n' > "$TMP/vazio/plugins/harness-core/scripts/install.sh"
  out=$(cd "$TMP/vazio" && AHC_REPO_URL="file://$TMP/repo" bash -s -- --list < "$ROOT/install.sh" 2>&1)
  [ "$?" = 0 ] && printf '%s\n' "$out" | grep -qx core && ! printf '%s\n' "$out" | grep -q COPIA-LOCAL
}
# Pré-requisito com passo pós-instalação (7ª coluna), como o `agent-browser install`.
after_fixture() {
  prereq_fixture
  printf 'ahc-falso-quatro\trecomendado\tquatro\t-\t-\thttps://example.invalid\tahc-falso-quatro install\n' >> "$TMP/prereqs.tsv"
}
t20() {
  # --check mostra o passo pós-instalação junto do comando, só para quem tem um.
  after_fixture
  run_prereqs --check
  grep -q 'ahc-falso-quatro: ausente (recomendado). Para instalar: brew install quatro; depois rode: ahc-falso-quatro install$' "$TMP/out" &&
    [ "$(grep -c 'depois rode' "$TMP/out")" = 1 ]
}
t21() {
  # Depois de instalar, o passo pós-instalação é avisado e não é executado.
  after_fixture
  run_prereqs --with-prereqs --yes
  [ "$status" = 0 ] && grep -q '^brew install quatro$' "$CALL_LOG" &&
    grep -q '^! ahc-falso-quatro: falta um passo, rode: ahc-falso-quatro install$' "$TMP/out" &&
    [ "$(grep -c 'falta um passo' "$TMP/out")" = 1 ] && [ "$(wc -l < "$CALL_LOG" | tr -d ' ')" = 3 ]
}
failures=0
total=0
for test in t1 t2 t3 t4 t5 t6 t7 t8 t9 t10 t11 t12 t13 t14 t15 t16 t17 t18 t19 t20 t21; do
  total=$((total + 1))
  if "$test"; then printf '%s: OK\n' "$test"; else printf '%s: FALHOU\n' "$test"; failures=$((failures + 1)); fi
done
printf '%s testes, %s falhas\n' "$total" "$failures"
[ "$failures" = 0 ]
