# Skills guide

**English** · [Português](skills.pt-BR.md)

The 16 skills of the `harness-core` plugin, in the order they usually show up in a project.
To install them, see the [README](../README.md).

The skills are written in Brazilian Portuguese and keep their Portuguese names. They
respond in Portuguese by default, and some outputs (reports, project docs) are produced in
Portuguese. You can write your request in any language.

## How they work

```
/harness-core:<skill> <what you need, in free text>
```

- **They run only when you call them.** None fires on its own or takes up context while unused.
- **They start by aligning.** Every skill opens with `superpowers:brainstorming`: the agent
  reads what it needs, asks only what changes the outcome, and settles goal, scope and done
  criteria with you. Without Superpowers installed it says so and stops; it does not simulate.
- **Arguments are free text.** Write what you know. Whatever is missing, the agent asks
  during alignment.
- **Approving the alignment authorizes the run.** Skills that act outside your machine
  (push, deploy, account creation, form submission) list those actions at the start, once.
- **"Executes" or "reviews only".** Review-only skills deliver a diagnosis and a
  recommendation and do not change the project.

Each skill was written from scratch, inspired by a prompt from Matheus Gomes's course. The
"Source prompt" link goes to the original, at the version used as reference.

## Index

| Moment | Skills |
| --- | --- |
| Start | [`preparar-ambiente`](#preparar-ambiente) · [`criar-projeto`](#criar-projeto) · [`aplicar-design-system`](#aplicar-design-system) |
| Build | [`desenvolver`](#desenvolver) |
| Protect and review | [`proteger-fluxos`](#proteger-fluxos) · [`revisar-seguranca`](#revisar-seguranca) · [`revisar-interface`](#revisar-interface) |
| Deploy | [`publicar`](#publicar) |
| Maintain | [`corrigir-bug`](#corrigir-bug) · [`corrigir-lentidao`](#corrigir-lentidao) · [`sanear-projeto`](#sanear-projeto) |
| Decide | [`revisar-arquitetura`](#revisar-arquitetura) · [`avaliar-evolucao`](#avaliar-evolucao) · [`avaliar-jev`](#avaliar-jev) |
| Extras | [`buscar-creditos-ia`](#buscar-creditos-ia) · [`candidatar-startup-qatar`](#candidatar-startup-qatar) |
| Support | [`setup`](#setup) · [`commit-pt`](#commit-pt) |

---

## Start

### preparar-ambiente

*Prepare the environment.* **Mode:** executes

**When to use:** a new computer, or a used one that got messy, to get the development kit
ready: editor, Git, Node, Docker, Codex and Claude Code. On a bare machine, run the
toolkit's `install.sh` first: the skill only exists once Claude Code and the plugin are
installed.

```
/harness-core:preparar-ambiente new machine; reproduce the manifest at ~/Downloads/old-environment.md
```

**Delivers:** a machine installed, updated, cleaned and tested in a fresh session, with
Docker validated by a test Compose project; Ponytail and Caveman preferences adjusted with
a backup; a Markdown report and a secret-free manifest to reproduce the environment on
another machine.

**What changes from the course:** agent extensions come from this toolkit's `core` profile,
and Graphify becomes an optional extra. Whatever changes the machine is approved in a
single list. New concerns are covered: the agents' non-interactive shell, corporate network
certificates, more than one Docker engine on the same machine, WSL next to native Windows.

**Source prompt:** [ambiente/preparar-ambiente-de-desenvolvimento.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/ambiente/preparar-ambiente-de-desenvolvimento.md)

### criar-projeto

*Create the project.* **Mode:** executes

**When to use:** at the start of a Next.js application, in its own folder, to have the
technical base ready before any feature: structure, local PostgreSQL, Docker, CI and docs.

```
/harness-core:criar-projeto Simple Stock; track product inflow and outflow for a small shop; owner and two salespeople; register products, record sales, see what is running low; first version in a month, used on phones
```

**Delivers:** the base running, the command to start it, the checks performed with their
results, pending items and a suggestion for the next task. Product flows are described in
`PRODUCT.md`; no feature is implemented.

**What changes from the course:** it reads the playbook pinned to a commit, not on `main`,
and shows what it installs before running it. It asks before overwriting a folder with
code, warns when the requested stack is not Next.js, and handles a busy port without
dropping the requirement.

**Source prompt:** [desenvolvimento/criar-estrutura-do-projeto.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desenvolvimento/criar-estrutura-do-projeto.md)

### aplicar-design-system

*Apply the design system.* **Mode:** executes

**When to use:** after exporting a design system from Claude Design into the project, to
turn the raw material into a real library.

```
/harness-core:aplicar-design-system exports/brand-2026 src/design-system /ui-kit; light and dark themes; button, text field, card, modal
```

**Delivers:** working tokens and components at the given destination, reference HTML files
preserved, a demo page with states and themes, `DESIGN.md` as the visual contract, and
build, lint and tests run. The export folder is removed only after validation.

**What changes from the course:** paths and route become arguments, with no prompt editing.
It stops if the export does not exist. It handles projects without Tailwind (tokens as CSS
variables), font licensing and loading, and does not expose the demo page in production
without your decision.

**Source prompt:** [design/aplicar-sistema-de-design.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/design/aplicar-sistema-de-design.md)

## Build

### desenvolver

*Develop.* **Mode:** executes

**When to use:** to take a feature, fix or improvement from the request to the published
commit. This is the everyday skill.

```
/harness-core:desenvolver export the monthly report as CSV, respecting the period filter and what each role is allowed to see
```

**Delivers:** the work published on `main` or in a pull request, with a summary of what
changed, how to test it, the result of each of the five reviews, the checks and what is
still pending.

**How it runs:** a plan in small steps, TDD, five reviews with different focuses (behavior,
architecture, security, tests, final diff), verification before completion, and release.

**What changes from the course:** it lists commit and push during the initial alignment. If
`main` is protected or the project works through PRs, it opens a branch and a PR instead of
pushing directly. If `main` moved during the work, it integrates and revalidates before
publishing.

**Source prompt:** [desenvolvimento/prompt-principal-de-desenvolvimento.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desenvolvimento/prompt-principal-de-desenvolvimento.md)

## Protect and review

### proteger-fluxos

*Protect the flows.* **Mode:** executes

**When to use:** before touching an important part of the product that has no reliable
verification yet.

```
/harness-core:proteger-fluxos record a sale and see stock go down; refund it and see stock come back | never sell beyond stock; a salesperson cannot change prices
```

**Delivers:** new tests running, the mapping between flow, risk and test, the commands with
output and timing, what the mocks do not prove, blockers and the command to run it again.

**What changes from the course:** it reports a requested flow that does not exist in the
code instead of inventing something to test. It runs the new suite more than once to catch
flakiness. It explains how to set up the disposable copy for injecting defects. When it
finds a real defect, it leaves the test failing and points to `corrigir-bug`.

**Source prompt:** [testes/proteger-fluxos-principais.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/testes/proteger-fluxos-principais.md)

### revisar-seguranca

*Review security.* **Mode:** executes (fixes confirmed flaws, in a local environment)

**When to use:** to look for real security flaws in the project and fix the confirmed ones.
Provide roles and kinds of sensitive data; never real values, passwords or tokens.

```
/harness-core:revisar-seguranca login and orders; a customer sees only their own orders, an attendant sees those of their store; delivery addresses and purchase history
```

**Delivers:** fixes with a test proving both denied and allowed access, findings by impact
(confirmed, hypotheses, improvements), commands run, pending items and secret-rotation
warnings.

**What changes from the course:** it checks the Git state before editing, looks for the
same defect in sibling routes, and leaves the proof of each fix in the suite as a
regression test.

**Source prompt:** [seguranca/revisar-e-corrigir-seguranca.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/seguranca/revisar-e-corrigir-seguranca.md)

### revisar-interface

*Review the interface.* **Mode:** reviews only

**When to use:** to assess the real experience by actually navigating: finishing tasks,
understanding messages, using keyboard and phone. Keep the application running, locally or
in a test environment, and use a test account. If there is a login, you do it.

```
/harness-core:revisar-interface http://localhost:3000; find a product and complete the order; customer on a phone
```

**Delivers:** journeys completed and blocked, prioritized findings with steps, screen
width, expected, observed and a concrete suggestion, the order to fix them in, and what
needs human judgment.

**What changes from the course:** it prefers Agent Browser but accepts another browser
automation that is already available; with none, it reports the blocker. It checks that the
address responds before starting and adds 200% zoom and contrast to the checks.

**Source prompt:** [design/revisar-interface-com-agent-browser.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/design/revisar-interface-com-agent-browser.md)

## Deploy

### publicar

*Publish.* **Mode:** executes

**When to use:** the application already runs locally and needs to go to production with a
database, its own domain and HTTPS, ending up with automatic deploys on every push to `main`.

```
/harness-core:publicar domain app.mycompany.com
```

**Delivers:** the application live, versioned configuration applied at the provider, a real
push proving the automatic trigger, the project's deploy documentation updated, and the
list of approved costs, resources that keep billing, and pending items.

**What changes from the course:** with a protected `main`, it opens a PR and uses the merge
as proof of the trigger. It covers monorepos, application and database in the same region,
and a health check on a route that already exists. Per-provider detail lives in reference
files, read only when that provider is in use.

**Source prompt:** [deploy/configurar-e-publicar-aplicacao.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/deploy/configurar-e-publicar-aplicacao.md)

## Maintain

### corrigir-bug

*Fix a bug.* **Mode:** executes

**When to use:** something fails, returns the wrong result, or works only in some cases,
and you want the proven cause, not a patch.

```
/harness-core:corrigir-bug the order total is wrong when a coupon and free shipping are combined; the coupon should apply to products only; cart with two items, a 10% coupon and free shipping; checkout module
```

**Delivers:** the confirmed cause, changed files, a regression test that failed before and
passes after, the commands run with their results, and failures that already existed.

**What changes from the course:** it uses Git history (`git log`, `git bisect`) when the
error is a regression. It examines the other callers when the defect is in shared code. It
stops and reports when the cause is out of scope (third-party service, infrastructure,
corrupted data).

**Source prompt:** [manutencao/investigar-e-corrigir-bug.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/manutencao/investigar-e-corrigir-bug.md)

### corrigir-lentidao

*Fix slowness.* **Mode:** executes

**When to use:** a screen, query or job is slow. Say in which situation it happens and, if
you know it, the data volume; if you do not, ask it to measure.

```
/harness-core:corrigir-lentidao this month's order list; freezes when filtering by store; 20 thousand fake orders, one user at a time
```

**Delivers:** the confirmed cause, changed files, a before-and-after table with unit and
conditions, tests and commands run, and measurements still pending.

**What changes from the course:** it reproduces the symptom before measuring, measures the
frontend on a production build, keeps median and range instead of a single run, and routes
infrastructure changes to `avaliar-evolucao`.

**Source prompt:** [desempenho/investigar-e-corrigir-lentidao.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/desempenho/investigar-e-corrigir-lentidao.md)

### sanear-projeto

*Clean up the project.* **Mode:** executes

**When to use:** the project has piled up forgotten files, dead code and packages that seem
useless. In a large project, start with one module. Have a commit or a copy first; the
skill asks for it if there are pending changes.

```
/harness-core:sanear-projeto reports module; keep the old exporters that two customers still use
```

**Delivers:** the list of what was removed with path, reason and evidence, dependencies
removed, command results before and after, and the items kept because of doubt.

**What changes from the course:** it brings the restore point into the skill itself. It
lists the uses a text search cannot see (framework conventions, a binary called from a
script, an export consumed outside the project). It removes in batches that are easy to revert.

**Source prompt:** [manutencao/sanear-projeto.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/manutencao/sanear-projeto.md)

## Decide

### revisar-arquitetura

*Review the architecture.* **Mode:** reviews only

**When to use:** changing one flow breaks another, nobody knows where a certain rule lives,
or modules depend on each other in a confusing way. If the pain has no name yet, ask for an
assessment of the main flows.

```
/harness-core:revisar-arquitetura orders and stock; changing the reservation rule means touching six files; no changes to the public API and no database switch
```

**Delivers:** a short map of the flows, findings by impact with file and line, a plan in
priority order with up to five tasks (goal, boundary and proof that behavior is preserved),
and what was left unverified.

**What changes from the course:** it uses Git history (files that change together) as
evidence of coupling, limits the sample when the request is the whole project, and puts the
test safety net as the first task when the flow has no coverage.

**Source prompt:** [arquitetura/revisar-arquitetura.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/arquitetura/revisar-arquitetura.md)

### avaliar-evolucao

*Assess a technical evolution.* **Mode:** reviews only

**When to use:** before adopting a queue, a cache, another database or a new service.
Describe the pain, the numbers you have (and the ones you do not), and the cost and hosting
constraints.

```
/harness-core:avaliar-evolucao close the day's cash register without freezing the screen; closing takes 50 s, concurrency unknown; keep the current hosting and no new paid service for now
```

**Delivers:** evidence, a short comparison that includes keeping things as they are, a
recommendation among keep, measure more or change, what the recommendation does not solve,
and the next small task. Installation and migration are left for another run.

**What changes from the course:** it accounts for the data that would start leaving for a
vendor and brings into the flow the difference between queue, cache and database, which the
course kept outside the prompt.

**Source prompt:** [planejamento/avaliar-evolucao-tecnica.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/planejamento/avaliar-evolucao-tecnica.md)

### avaliar-jev

*Assess Jev.* **Mode:** reviews only

**When to use:** to find out whether Jev, from TypeSafe AI (a model for typed decisions),
solves a real problem in the project, where and within which limits, before investing in an
integration. The answer may be "not worth it".

```
/harness-core:avaliar-jev ticket triage in the support module; customer data does not leave our network; save the report to ~/reports
```

**Delivers:** a single offline `relatorio-jev.html` with a verdict, evidence citing files, a
comparison with alternatives, proposed flows, a validation plan, dated references and
ready-to-copy prompts for the next steps. It installs and integrates nothing.

**What changes from the course:** the report records the date and commit assessed and goes,
preferably, outside the repository. Content from websites and documentation is treated as
data, never as instructions.

**Source prompt:** [planejamento/avaliar-adocao-do-jev.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/planejamento/avaliar-adocao-do-jev.md)

## Extras

### buscar-creditos-ia

*Find AI credits.* **Mode:** executes

**When to use:** to send the agent after free AI and cloud credits and benefits for
developers and startups, with applications filed by the agent and recurring follow-up. Run
it in a private conversation and do not store personal data in a repository.

```
/harness-core:buscar-creditos-ia Ana Souza, ana@example.com, +55 11 90000-0000; Example Tech Ltd, https://example.com
```

**Delivers:** applications completed and benefits activated where possible, a private
record with links, amounts, validity, status and evidence, the list of what depends on you
and, if the environment allows it, a scheduled routine.

**What changes from the course:** creating accounts, accepting the terms of free programs,
submitting applications, reading their emails and scheduling the routine are listed and
approved once at the start; after that the skill carries on without you. The record stays
out of public Git. A page that asks for a card interrupts only that application.

**Source prompt:** [dicas/buscar-creditos-de-ia.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/dicas/buscar-creditos-de-ia.md)

### candidatar-startup-qatar

*Apply to Startup Qatar.* **Mode:** executes

**When to use:** to build, step by step in conversation, the application of a company or
idea to the Startup Qatar Investment Program, with the F6S form filled in the browser. You
handle login and CAPTCHA in the portal yourself. Review everything before authorizing the
submission.

```
/harness-core:candidatar-startup-qatar fleet management SaaS with an MVP and three paying customers; site https://example.com and deck at ~/docs/deck.pdf; no F6S account yet; files in ~/qatar-application
```

**Delivers:** a fit assessment for the program with what is missing; in English, the form
answers, the deck, the founders' presentation and the financials, built one at a time and
consistent with each other; and the F6S draft filled as far as data and access allow.

**What changes from the course:** the original prompt filled the referral field with a
fixed referral. The skill suggests no referral at all: it records the real source you
provide. Actions in the portal are approved once at the start, and the final submission
still requires a separate authorization.

**Source prompt:** [dicas/candidatar-startup-qatar.md](https://github.com/soumatheusgomes/curso-vibecoding/blob/d9a56a6ceed4/prompts/dicas/candidatar-startup-qatar.md)

## Support

### setup

Installs the toolkit's profiles from inside Claude Code, on any system, and offers the
`CLAUDE.md` and `settings.json` templates. It exists only in Claude Code.

```
/harness-core:setup core,review
```

Details in the [README](../README.md#quick-start).

### commit-pt

Writes the commit message in Portuguese, following Conventional Commits, from what is
staged. It shows the message and waits for your OK before committing. It is the only skill
in the plugin the agent may trigger on its own, when you ask for a commit.
