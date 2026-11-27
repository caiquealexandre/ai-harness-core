---
name: commit-pt
description: Escreve a mensagem de commit em português no padrão Conventional Commits a partir do que está staged. Use quando a pessoa pedir para commitar ou para sugerir uma mensagem de commit.
---

# Commit em português

1. Rode `git diff --cached --stat` e `git diff --cached` para ver o que entra no commit.
2. Se nada estiver staged, pare e pergunte quais arquivos devem entrar.
3. Se o diff mistura assuntos diferentes, sugira separar em mais de um commit.
4. Escolha o tipo: `feat`, `fix`, `docs`, `refactor`, `test`, `perf` ou `chore`.
5. Escreva o assunto como `tipo(escopo): descrição`, em minúsculas, sem ponto final e com até 72 caracteres. Exemplo: `fix(login): mensagem clara quando a senha expira`.
6. No corpo (opcional), explique o porquê da mudança, não o como.
7. Mostre a mensagem e espere o OK antes de rodar `git commit`.
