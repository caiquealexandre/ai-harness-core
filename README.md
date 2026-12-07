# ai-harness-core

**English** · [Português](README.pt-BR.md)

Everything I use to build software with agents in Claude Code, installable with one
command, plus 14 skills that take a project from an empty machine to maintenance in
production.

- **A profile-based installer.** Pick what you want (`core`, `review`, `frontend`…) and it
  pulls each plugin and skill from its original repository.
- **14 development skills.** One for each moment of a project: prepare the machine, create
  the project, develop, review, deploy, fix, decide what comes next.
- **Optional templates** for `CLAUDE.md` and `settings.json`, applied with a diff and only
  with your approval.

> The skills are written in Brazilian Portuguese, and so are their names. They respond in
> Portuguese by default, and some outputs (reports, project docs) are produced in Portuguese.
> You can still write your request in any language.

## Contents

1. [Quick start](#quick-start)
2. [Developing with the skills](#developing-with-the-skills)
3. [What gets installed](#what-gets-installed)
4. [Prerequisites](#prerequisites)
5. [Optional templates](#optional-templates)
6. [Other agents](#other-agents)
7. [Update and uninstall](#update-and-uninstall)
8. [Troubleshooting](#troubleshooting)
9. [Credits and license](#credits-and-license)

## Quick start

### I already use Claude Code

Inside a session:

```
/plugin marketplace add caiquealexandre/ai-harness-core
/plugin install harness-core@ai-harness-core
/harness-core:setup
```

The `setup` skill asks which profiles you want, shows what it will install, and installs
it. It works on macOS, Linux, WSL and native Windows. Afterwards, open a new session so
the plugins load.

### I am starting from scratch

1. Install Claude Code with the [official installer](https://code.claude.com/docs/en/setup).
2. In a terminal (macOS, Linux or WSL), download the toolkit and open the menu:

```bash
git clone https://github.com/caiquealexandre/ai-harness-core.git
cd ai-harness-core
./install.sh
```

The menu lets you check prerequisites, install the `core` profile, choose profiles, or
install everything. If you prefer a single line:

```bash
curl -fsSL https://raw.githubusercontent.com/caiquealexandre/ai-harness-core/main/install.sh | bash -s -- --profile core
```

3. Open Claude Code in your project folder and run `/harness-core:preparar-ambiente` to
   finish setting up the machine (editor, Node, Docker and the rest).

### Installer options

| Command | What it does |
| --- | --- |
| `./install.sh` | Interactive menu |
| `./install.sh --check` | Checks prerequisites and shows how to install what is missing. Changes nothing |
| `./install.sh --profile core,review` | Installs the given profiles |
| `./install.sh --profile all --with-prereqs` | Installs every profile and the missing prerequisites too |
| `./install.sh --dry-run --profile all` | Prints the commands without running them |
| `./install.sh --list` | Lists the profiles |
| `--yes` | Does not ask for confirmation |

You can run the installer again at any time: whatever is already installed is skipped. The
script itself never writes to your `settings.json` or `CLAUDE.md`; `claude plugin install`
only registers each plugin under `enabledPlugins`. Its messages are in Portuguese.

## Developing with the skills

Each skill is a complete playbook for one moment of a project. You call it, describe what
you need, and the agent drives: first it aligns goal, scope and done criteria with you
(that is the `superpowers:brainstorming` skill), then it executes or delivers the review.

```
/harness-core:<skill> <what you need>
```

They run only when you call them. None fires on its own, and none takes up context while
unused.

### The cycle

```mermaid
flowchart TD
    A["1 · preparar-ambiente"] --> B["2 · criar-projeto"]
    B --> C["3 · aplicar-design-system"]
    C --> D["4 · desenvolver"]
    D --> E["5 · proteger-fluxos · revisar-seguranca · revisar-interface"]
    E --> F["6 · publicar"]
    F --> G["7 · maintain: corrigir-bug · corrigir-lentidao · sanear-projeto"]
    G --> H["8 · decide: revisar-arquitetura · avaliar-evolucao · avaliar-jev"]
    G --> D
    H --> D
```

You do not have to follow the order. In an existing project, start from the table row
that describes your situation.

### Which skill to use

| My situation | Skill | The agent |
| --- | --- | --- |
| New computer, or a messy environment | `preparar-ambiente` | executes |
| I have an idea and no code yet | `criar-projeto` | executes |
| I exported a design system and want it in the project | `aplicar-design-system` | executes |
| I want a feature, fix or improvement, from request to release | `desenvolver` | executes |
| The important flows have no tests | `proteger-fluxos` | executes |
| I want to find and fix security flaws | `revisar-seguranca` | executes |
| I want to know where the interface gets in the user's way | `revisar-interface` | reviews only |
| Going live: application, database, domain and HTTPS | `publicar` | executes |
| Something broke or returns the wrong result | `corrigir-bug` | executes |
| A screen, query or job is slow | `corrigir-lentidao` | executes |
| The project has piled up leftovers and unused dependencies | `sanear-projeto` | executes |
| Changing the code got hard and I do not know why | `revisar-arquitetura` | reviews only |
| I am unsure whether I need a queue, a cache or another database | `avaliar-evolucao` | reviews only |
| I want to know whether Jev makes sense in my project | `avaliar-jev` | reviews only |

"Reviews only" means the skill delivers a diagnosis and recommendations and does not
change the project. The [skills guide](docs/skills.md) covers, for each one, when to use
it, an example call and what it delivers.

### An example, from request to commit

```
/harness-core:desenvolver exportar o relatório mensal em CSV, respeitando o filtro de período e o que cada perfil pode ver
```

(That asks for a monthly CSV export that respects the period filter and per-role visibility.)

1. **Alignment.** The agent reads the code involved and asks the questions that change the
   outcome: which columns, what happens with an empty period, who may export. It also lists
   what it will do outside your machine (commit and push). You approve.
2. **Plan.** Small steps, each with the check that proves it worked.
3. **TDD.** A test that fails for the right reason, the minimal implementation, refactoring
   with everything green.
4. **Five reviews**, each with one focus: behavior, architecture, security, tests and the
   final diff. Confirmed findings are fixed before the next review.
5. **Verification and release.** Acceptance criteria checked, suite run, commit and push. If
   `main` is protected, the agent opens a pull request.

You follow along and decide; after the initial approval it stops only if a new decision
comes up that changes scope, cost or risk.

### Authorization

Calling a skill and approving the initial alignment authorizes the whole run. That is why
skills that act outside your machine (push, deploy, account creation)
list those actions at the start, once, so you approve knowing what is coming.

## What gets installed

| Profile | What for | Contents |
| --- | --- | --- |
| `core` (default) | The minimum for working with a harness | harness-core, superpowers, aia-harness, caveman, ponytail, context7 |
| `review` | Quality and review | code-review, pr-review-toolkit, security-guidance, review-loop, commit-commands, feature-dev, hookify, claude-md-management, claude-code-setup, github |
| `codex` | A second agent to delegate to and review with | codex |
| `memory` | Memory across sessions | claude-mem, obsidian |
| `frontend` | Interface and animation | frontend-design, ui-ux-pro-max, gsap-skills and 16 skills (React, animation, Three.js, SVG) |
| `lsp-typescript`, `lsp-python`, `lsp-java`, `lsp-csharp`, `lsp-php` | Code intelligence per language | one LSP plugin each |
| `cerebro` | A second brain in Obsidian, shared by every project | cerebro (hooks, MCP server, vault skeleton) |
| `extras` | The rest | marketing-skills, drawio-skill, find-skills |
| `all` | Everything above | |

The [tool catalog](docs/tools.md) explains each item, with repository and license. No
third-party code is copied here: the installer fetches everything from the source.

Each profile is a text file in
[`plugins/harness-core/profiles/`](plugins/harness-core/profiles/), one line per item. To
build your own, copy one and edit it.

### The `cerebro` profile

`cerebro` is a second plugin in this marketplace. It gives Claude Code long-term memory in
an Obsidian vault shared by all your projects: each session starts with the index of what
you already learned, in any project, and ends by logging what is worth keeping. It needs
`uv` and Node.js 18 or newer, and it asks for the vault folder:

```
/plugin configure cerebro@ai-harness-core
/cerebro:setup
```

`/cerebro:setup` creates the vault skeleton when the folder is new. Until the folder is
set, the plugin stays off and says so in one line at the start of each session. It adds
context to every session and makes one background model call when a session ends: the
[plugin README](plugins/cerebro/README.md) has the token cost and how to turn each part off.

## Prerequisites

| Program | Level | What for |
| --- | --- | --- |
| git | required | Everything |
| Claude Code | required | The agent and the plugin manager |
| Node.js | recommended | `npx skills` and the hooks of several plugins |
| GitHub CLI | recommended | Pull requests and publishing |
| uv | recommended | MCP servers written in Python, such as the one in the `cerebro` profile |
| RTK | recommended | Shrinks command output before it reaches the agent |
| Codex CLI | recommended | The `codex` and `review` profiles |
| Agent Browser | recommended | The `revisar-interface` skill |

`./install.sh --check` shows what is missing and the official command for each item.
`--with-prereqs` installs the missing ones through Homebrew or apt, confirming one by one.
Whatever those two do not carry stays pending, with the official command for you to run.

When a tool asks for a step after it is installed, the installer tells you and leaves that
step to you: Agent Browser only navigates after `agent-browser install`, which downloads the
browser.

## Optional templates

The `setup` skill offers two templates. They are merged into what you already have and
never replace the file: the skill makes a backup, shows the diff and writes only after
your approval.

- [`settings.json`](plugins/harness-core/templates/settings.json): `acceptEdits` mode and a
  deny list for `git push --force`, `git reset --hard`, reading `.env` and `~/.ssh`. Only
  the `permissions` key is touched. There is no `bypassPermissions`.
- [`CLAUDE.md`](plugins/harness-core/templates/CLAUDE.md): division of work between Claude
  (plans, decides, reviews) and Codex (executes well-scoped tasks). Offered only when the
  `codex` profile is installed.

Deny rules are a convenience, not a security boundary: a Bash command written another way
can slip past them, and a `Read` rule does not stop the same file being read through Bash.

## Other agents

The skills follow the open `SKILL.md` format and can be installed in Codex, Cursor and
other agents with the [`skills`](https://github.com/vercel-labs/skills) CLI:

```bash
npx skills add caiquealexandre/ai-harness-core
```

Outside Claude Code this is best effort:

- Each skill's description sits in the agent's context, and the agent may trigger it
  without being asked. Skills with external effects say in their description that they
  must be used only on request.
- The plugin installer and the `setup` skill are for Claude Code only.
- The skills assume Superpowers is installed in the agent.

## Update and uninstall

```bash
claude plugin marketplace update ai-harness-core
claude plugin update harness-core@ai-harness-core
```

```bash
claude plugin uninstall harness-core@ai-harness-core
claude plugin marketplace remove ai-harness-core
```

Third-party plugins are independent: update or remove each one with `claude plugin`, or
through the `/plugin` menu inside Claude Code.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| The skill does not show up after installing | Open a new session or run `/reload-plugins` |
| The agent says `superpowers:brainstorming` is unavailable | Install the `core` profile; the skills do not simulate Superpowers |
| `npx: command not found` when installing standalone skills | Install Node.js; plugins are installed even without it |
| One item failed in the middle of the installation | The others carry on. Run it again: whatever is already in is skipped |
| `revisar-interface` reports there is no browser | Install Agent Browser (`./install.sh --check` shows how) and run `agent-browser install`, which downloads the browser |
| An LSP plugin is installed but shows no diagnostics | The language server is missing on the machine; the plugin tells you which one |

## Credits and license

The 14 skills were written from scratch, in original wording, inspired by the prompts from
Matheus Gomes's course at [soumatheusgomes/curso-vibecoding](https://github.com/soumatheusgomes/curso-vibecoding).
Each skill follows the workflow of its corresponding prompt; the [skills guide](docs/skills.md)
points to each original and says what changes. No text from the course is reproduced here.

The plugins and skills that the profiles install belong to their authors and stay in
their source repositories, listed in the [tool catalog](docs/tools.md).

This repository is distributed under the [MIT license](LICENSE).
