# cerebro

**English** · [Português](README.pt-BR.md)

A second brain for Claude Code, kept in an Obsidian vault. One vault for all your
projects: every session starts knowing what you already decided and learned anywhere, and
ends by logging what is worth keeping. The model reads and writes the vault through an MCP
server, never by touching the files.

Part of [ai-harness-core](../../README.md). The injected texts, the skills and the vault
tags are in Brazilian Portuguese.

## What you need

| Program | Why |
| --- | --- |
| Claude Code 2.1.332 or newer | Plugins with options. That is the version it was tested on; an older one may lack options the session log needs |
| Node.js 18 or newer | The hooks |
| [uv](https://docs.astral.sh/uv/getting-started/installation/) | `uvx` runs the MCP server |
| Obsidian (optional) | To browse the vault. The plugin only needs the folder |

macOS and Linux. On Windows, use WSL.

## Install

Inside Claude Code:

```
/plugin marketplace add caiquealexandre/ai-harness-core
/plugin install cerebro@ai-harness-core
/plugin configure cerebro@ai-harness-core
/cerebro:setup
```

`/plugin configure` asks for the vault folder. It may be a folder that does not exist yet,
or a vault you already use. `/cerebro:setup` then creates what is missing (six folders,
five note templates, the graph colors) and never overwrites a file. Restart the session
when it finishes.

From a terminal, in one step:

```bash
claude plugin install cerebro@ai-harness-core --config vault_path=~/vault
```

Or with the installer of this repository: `./install.sh --profile cerebro`.

### Options

| Option | Default | What it does |
| --- | --- | --- |
| `vault_path` | none, required | The vault folder |
| `session_log` | `true` | Logs each session to the daily note when the session ends |

## What it does

| When | What |
| --- | --- |
| Session start | Adds to the model's context: the current project's note (description and next steps), the index of every knowledge note by domain, and a reminder when daily notes are waiting to be compiled. Then refreshes the generated notes and the map |
| Every prompt | A reminder of about 80 tokens to search the vault before answering anything that depends on earlier context |
| Before a file tool or shell command | Blocks direct access to the vault's files and names the server tool to use instead. `.obsidian/`, reading `daily/` and plain git commands are allowed |
| Session end | If the session had at least 4 turns of conversation (local commands do not count), a background call to `sonnet` decides whether it is worth logging and, if so, appends one entry to today's daily note |

The guard steers the model towards the server. It is not a security boundary: for shell
commands it looks for the vault's path in the command text, so a command written to get
around it passes (a relative path run from inside the vault, for example).

Two skills come with it. `cerebro:protocolo` holds the vault rules (how to search, the
entry format, how to write an atomic note, how to compile daily notes) and the model loads
it when needed. `/cerebro:setup` is the one you call.

The server is [Swapo-Finance/obsidian-mcp](https://github.com/Swapo-Finance/obsidian-mcp)
(MIT), pinned to a commit and downloaded by `uvx` the first time it starts.

### The vault

```
01-projects/   one note per project, named after the project folder
02-areas/      ongoing responsibilities
03-knowledge/  atomic notes: one claim per note, the title is the claim
04-resources/  reference material and the generated indexes
daily/         one file per day, with one entry per session
templates/     the templates the server validates against
```

The knowledge grows in two steps. Sessions are logged to `daily/`. At the start of a later
session the model compiles the pending daily notes: each lasting fact (a decision and its
reason, an attempt that failed and why, an environment trap, a preference) becomes an
atomic note in `03-knowledge/`. The titles of those notes are the index every session
receives.

### The map

Each session start redraws `cerebro-mapa-sinaptico.canvas` at the vault root: the vault as
a brain in sagittal section, one cell per note, one edge per real wikilink, each region
sized by how many notes it holds.

| Region | Holds |
| --- | --- |
| Frontal lobe | Notes tagged `decisao` or `preferencia` |
| Parietal lobe | `padrao`, `workflow` |
| Occipital lobe | The rest of the knowledge notes (stack) |
| Cerebellum | `armadilha`, `ambiente`, `gotcha` |
| Temporal lobe | `01-projects/` |
| Corpus callosum | `04-resources/` and `02-areas/` |
| Hippocampus | `daily/` |
| Brainstem | `templates/` |

If the Extended Graph community plugin is installed in the vault, the same layout goes to
a graph state called "Cérebro", with each note pinned in its region.

## Token cost

| Where | When | Rough cost |
| --- | --- | --- |
| Project orientation | Session start, if the project has a note | Up to 450 tokens |
| Index | Session start | 1,600 to 2,500 tokens in a mature vault; almost nothing in a new one |
| Pending daily notes | Session start, when there are any | About 200 tokens |
| Reminder | Every prompt | About 80 tokens |
| Description of the protocol skill | Always | About 60 tokens |
| Tool definitions of the server | As Claude Code loads tools | Outside the plugin's control |
| Session log | Session end, 4 turns or more | One background call to `sonnet`, with up to 60,000 characters of input |

The index is capped at 6,500 characters and the whole injection at 9,500. Past that, the
rest of the index becomes one line pointing to `04-resources/indice.md`.

The session-start injection happens again when a session is resumed, cleared or compacted.
Compiling pending daily notes is work the model does in your session, so it costs tokens
there, in proportion to how much was logged.

## What it writes to your vault

Besides what the model writes through the server, the hooks write these files themselves:

- `04-resources/indice.md`, `moc-decisoes.md`, `moc-armadilhas.md`, `moc-padroes.md`,
  `moc-stack.md`;
- `02-areas/preferencias-de-trabalho.md`, `padroes-de-engenharia.md`,
  `decisoes-de-arquitetura.md`;
- `cerebro-mapa-sinaptico.canvas`;
- the `Projeto:` line of the last seven days of daily notes, to add the wikilink when the
  project has a note;
- `.obsidian/graph.json`, only when it exists and has no color groups;
- the "Cérebro" state in Extended Graph's data file, only when that plugin is installed.

The eight generated notes carry `generated: true`. If a note with one of those names
already exists without that mark, the plugin leaves it alone and tells you. Still, a
dedicated vault is the simplest setup.

## Privacy

- The session log sends a text digest of the last turns of the session to the model,
  through your own Claude Code account, the same one the session used. Nothing else leaves
  your machine.
- When a log cannot be written, its digest is kept in the plugin's data folder
  (`~/.claude/plugins/data/cerebro-ai-harness-core/log/<project>/pending/`) and the next
  session says how many there are. They contain conversation text and only your user can
  read them. Delete the files when you no longer want them.
- The daily entry is written by a model from the text of the session. If the session read
  third-party content (a web page, a file), instructions hidden in it can influence what
  gets logged. The logger has one tool, appending to the daily note, and receives the
  transcript marked as data. That lowers the risk without removing it: read the daily note
  before promoting anything from it to a note.
- The server's code comes from GitHub, pinned to a commit.

## Turning things off

| To | Do |
| --- | --- |
| Stop the session log | `/plugin configure cerebro@ai-harness-core` and set `session_log` to `false` |
| Turn the plugin off | `/plugin disable cerebro@ai-harness-core` |
| Remove it | `/plugin uninstall cerebro@ai-harness-core`. The vault stays as it is |

## Troubleshooting

Every problem the plugin can detect shows up as a one-line message at the start of the
session.

| Message | What to do |
| --- | --- |
| The vault folder is not configured | `/plugin configure cerebro@ai-harness-core` |
| The vault folder does not exist, or folders are missing | `/cerebro:setup` |
| Node.js not found, or the Node.js found could not run the plugin | Install Node 18 or newer. The launcher looks in the PATH, nvm, Volta, fnm, asdf, mise and Homebrew |
| `uvx` not found | Install `uv`, then `/mcp` to reconnect |
| A note exists and was not generated by the plugin | Rename your note, or keep it: the plugin will not touch it |
| Session logs were not written | Read the digests in the `pending/` folder. Usually the model call failed (not logged in, no network) |
| The model says the vault tools are missing | `/mcp`, and reconnect the `obsidian` server of the plugin |

## Development

```bash
node --test plugins/cerebro/tests/*.test.mjs
sh plugins/cerebro/tests/run_test.sh
```

The tests build vaults in temporary folders and use a fake `claude`, so they need neither a
real vault nor a login.

## License

MIT, like the rest of the repository.
