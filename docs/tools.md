# Tool catalog

**English** · [Português](tools.pt-BR.md)

Everything the profiles install comes from each project's own repository. No third-party
code is copied into this repository. The single source of truth for what each profile
contains is the set of files in [`plugins/harness-core/profiles/`](../plugins/harness-core/profiles/).

Licenses were checked on 2026-11-27 through the GitHub API. "No license" means the
repository does not declare one: you can install and use it, but all rights stay with the author.

## `core` — the minimum for working with a harness

| Tool | What it does | Why it is in the profile | Source | License |
| --- | --- | --- | --- | --- |
| harness-core | This toolkit's 14 skills, plus `setup` and `commit-pt` | It is the toolkit itself | [caiquealexandre/ai-harness-core](https://github.com/caiquealexandre/ai-harness-core) | MIT |
| superpowers | A disciplined workflow: align before building, plans, TDD, review, verify before claiming done | Every skill in the toolkit starts with `superpowers:brainstorming` | [obra/superpowers](https://github.com/obra/superpowers) | MIT |
| aia-harness | Scans a project and scaffolds the Claude Code harness: hooks, rules, agents, `settings.json`, per-domain `CLAUDE.md` | It is what turns an ordinary repository into an agent-ready project | [leandrosilvaferreira/claude-plugins-registry](https://github.com/leandrosilvaferreira/claude-plugins-registry) | No license |
| caveman | Short chat replies without losing technical accuracy | Fewer output tokens and less text to read | [JuliusBrussee/caveman](https://github.com/JuliusBrussee/caveman) | Apache-2.0 |
| ponytail | Pushes the agent toward the simplest solution that works | Avoids abstractions and code nobody asked for | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | MIT |
| context7 | MCP server with current library documentation | The agent looks up the right version instead of recalling it | [upstash/context7](https://github.com/upstash/context7) | MIT |

## `review` — quality and review

All from [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) (Apache-2.0), except `review-loop`.

| Tool | What it does |
| --- | --- |
| code-review | Multi-agent pull request review that filters false positives |
| pr-review-toolkit | Specialized reviewers: tests, error handling, types, comments, simplification |
| security-guidance | Security warnings while editing and a diff review at the end |
| commit-commands | Commands for commit, push and opening a PR |
| feature-dev | Feature workflow with exploration, architecture and review agents |
| hookify | Creates hooks from Markdown rules or from what went wrong in a conversation |
| claude-md-management | Audits and improves `CLAUDE.md` files |
| claude-code-setup | Analyzes a project and recommends Claude Code automations |
| github | Official GitHub MCP server (requires authentication) |
| review-loop | Claude implements, Codex reviews independently, Claude addresses the feedback. Source: [hamelsmu/claude-review-loop](https://github.com/hamelsmu/claude-review-loop), no license. Requires the Codex CLI |

## `codex` — a second agent

| Tool | What it does | Source | License |
| --- | --- | --- | --- |
| codex | Delegate tasks and request reviews from Codex inside Claude Code. Requires the Codex CLI and an OpenAI account | [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc) | Apache-2.0 |

## `memory` — memory across sessions

| Tool | What it does | Source | License |
| --- | --- | --- | --- |
| claude-mem | Records what happened in a session and brings it back in the next one. Has optional paid features | [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | Apache-2.0 |
| obsidian | Skills for writing notes, bases and canvases in Obsidian's formats | [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | MIT |

## `cerebro` — a second brain in Obsidian

| Tool | What it does | Source | License |
| --- | --- | --- | --- |
| cerebro | Long-term memory across projects in an Obsidian vault: adds the vault index to each session, logs the session when it ends, blocks direct file access to the vault and draws it as a map | This repository, [`plugins/cerebro`](../plugins/cerebro/) | MIT |
| obsidian-mcp | The MCP server the plugin declares. Reads and writes the vault, checking templates, wikilinks and slugs. `uvx` downloads it, pinned to a commit, when the server starts | [Swapo-Finance/obsidian-mcp](https://github.com/Swapo-Finance/obsidian-mcp) | MIT |

Needs `uv` and Node.js 18 or newer. Obsidian itself is optional, since the vault is plain
Markdown. So is the Extended Graph community plugin, which the map uses to pin notes in
Obsidian's graph view.

## `frontend` — interface and animation

| Tool | Kind | What it does | Source | License |
| --- | --- | --- | --- | --- |
| frontend-design | plugin | Visual direction for interfaces that do not look templated | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Apache-2.0 |
| ui-ux-pro-max | plugin | Searchable base of styles, palettes, typography and UX guidelines | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT |
| gsap-skills | plugin | Official GSAP skills: tweens, timelines, ScrollTrigger, React | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) | MIT |
| vercel-react-best-practices, web-design-guidelines | skills | React best practices and interface review | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | No license |
| animate, improve-animations | skills | Build and audit interface animations | [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT |
| threejs-* (10 skills) | skills | Three.js: scene, geometry, materials, lighting, shaders, animation, interaction | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) | MIT |
| holographic-ui | skill | Components with a holographic look | [Marvellbrazil/my-agentic-skills](https://github.com/Marvellbrazil/my-agentic-skills) | MIT |
| anatomy | skill | Interactive isometric SVG figures that explain systems | [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy) | MIT |

## `lsp-<language>` — code intelligence

One profile per language, all from [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) (Apache-2.0).
Each plugin needs its language server installed on the machine; the plugin itself tells you which one.

| Profile | Plugin | Server |
| --- | --- | --- |
| `lsp-typescript` | typescript-lsp | TypeScript Language Server |
| `lsp-python` | pyright-lsp | Pyright |
| `lsp-java` | jdtls-lsp | Eclipse JDT.LS |
| `lsp-csharp` | csharp-lsp | C# language server |
| `lsp-php` | php-lsp | Intelephense |

## `extras`

| Tool | Kind | What it does | Source | License |
| --- | --- | --- | --- | --- |
| marketing-skills | plugin | Marketing skills: copy, SEO, email, ads, launches | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | MIT |
| drawio-skill | skill | Generates draw.io diagrams from text or code | [Agents365-ai/drawio-skill](https://github.com/Agents365-ai/drawio-skill) | MIT |
| find-skills | skill | Finds installable skills for a need | [vercel-labs/skills](https://github.com/vercel-labs/skills) | MIT |

## Prerequisites

The installer checks these programs with `--check` and installs the missing ones with `--with-prereqs`.

| Program | Level | What for | Source | License |
| --- | --- | --- | --- | --- |
| git | required | Everything | [git-scm.com](https://git-scm.com/downloads) | GPL-2.0 |
| Claude Code | required | The agent and the plugin manager | [claude.com/claude-code](https://claude.com/claude-code) | Proprietary |
| Node.js | recommended | `npx skills` and the hooks of several plugins | [nodejs.org](https://nodejs.org) | MIT |
| GitHub CLI | recommended | Pull requests and publishing | [cli.github.com](https://cli.github.com) | MIT |
| uv | recommended | Runs MCP servers written in Python, such as the one in the `cerebro` profile | [astral-sh/uv](https://github.com/astral-sh/uv) | Apache-2.0 or MIT |
| RTK | recommended | Compacts the output of common commands before it reaches the agent | [rtk-ai/rtk](https://github.com/rtk-ai/rtk) | Apache-2.0 |
| Codex CLI | recommended | Second agent, used by the `codex` and `review` profiles | [openai/codex](https://github.com/openai/codex) | Apache-2.0 |
| Agent Browser | recommended | Real navigation in `revisar-interface`; after installing, run `agent-browser install` to download the browser | [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | Apache-2.0 |

## What was left out

- **Graphify**, mentioned in the course that inspired the skills: it is not part of the author's setup. Install it separately if you want it.
