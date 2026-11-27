#!/usr/bin/env python3
"""Verifica as skills do plugin harness-core.

Regras: limite de caracteres por skill (scripts/budgets.tsv), frontmatter, links
relativos dos Markdown e, com --originals, ausência de texto copiado do curso.

Uso:
  python3 scripts/check_skills.py [--only SKILL] [--originals DIR] [--self-test]
"""
import argparse
import pathlib
import re
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SKILLS = ROOT / "plugins" / "harness-core" / "skills"
BUDGETS = ROOT / "scripts" / "budgets.tsv"
NGRAM = 8
DESCRIPTION_MAX = 200
SKIP_DIRS = {".git", ".superpowers", ".claude", "node_modules", "__pycache__"}
SKIP_DOCS = ROOT / "docs" / "superpowers"


def normalize(text):
    """Minúsculas, só palavras, um espaço entre elas. URLs saem: são identificadores, não prosa."""
    text = re.sub(r"https?://\S+", " ", text)
    return " ".join(re.findall(r"\w+", text.lower()))


def ngrams(text, n=NGRAM):
    words = text.split()
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}


def frontmatter(text):
    """Chaves de primeiro nível do frontmatter; linhas indentadas são ignoradas."""
    match = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not match:
        return {}
    data = {}
    for line in match.group(1).splitlines():
        if not line.strip() or line[0] in " \t#":
            continue
        key, _, value = line.partition(":")
        data[key.strip()] = value.strip().strip("\"'")
    return data


def skill_files(skill_dir):
    return sorted(p for p in skill_dir.rglob("*") if p.is_file() and p.name != ".DS_Store")


def skill_text(skill_dir):
    return "\n".join(p.read_text(encoding="utf-8") for p in skill_files(skill_dir))


def skill_size(skill_dir):
    """Caracteres de todos os arquivos da pasta da skill (SKILL.md + references/)."""
    return sum(len(p.read_text(encoding="utf-8")) for p in skill_files(skill_dir))


def strip_fences(text):
    return re.sub(r"^```.*?^```", "", text, flags=re.S | re.M)


def relative_links(text):
    links = re.findall(r"\[[^\]]*\]\(([^)\s]+)\)", strip_fences(text))
    return [
        link for link in links
        if not re.match(r"(https?:|mailto:|#)", link) and "$" not in link and "<" not in link
    ]


def load_budgets():
    rows = {}
    for line in BUDGETS.read_text(encoding="utf-8").splitlines()[1:]:
        if line.strip():
            skill, origin, limit = line.split("\t")
            rows[skill] = (origin, int(limit))
    return rows


def check_skill(name, budgets):
    """Devolve (erros, linha_de_resumo) para uma skill."""
    errors = []
    skill_dir = SKILLS / name
    skill_md = skill_dir / "SKILL.md"
    if not skill_md.is_file():
        return [f"ERRO {name}: pasta ausente"], None
    text = skill_md.read_text(encoding="utf-8")
    meta = frontmatter(text)
    if meta.get("name") != name:
        errors.append(f"ERRO {name}: `name` do frontmatter ({meta.get('name')!r}) difere da pasta")
    description = meta.get("description", "")
    if not description or description[0] in ">|":
        errors.append(f"ERRO {name}: `description` ausente ou em mais de uma linha")
    raw = re.search(r"^description:[ \t]*(.*)$", text, re.M)
    if raw and raw.group(1)[:1] not in "\"'" and re.search(r": | #", raw.group(1)):
        errors.append(
            f"ERRO {name}: description sem aspas contém ': ' ou ' #', o que quebra o YAML "
            "(o CLI `skills` ignora a skill); reescreva sem dois-pontos ou ponha entre aspas"
        )
    summary = None
    if name in budgets:
        _, limit = budgets[name]
        body = text.split("\n---\n", 1)[-1]
        size = skill_size(skill_dir)
        summary = f"{name:26} {size:>6} / {limit:<6} {size * 100 // limit:>3}%"
        if size > limit:
            errors.append(f"ERRO {name}: {size} caracteres, limite {limit} (excesso de {size - limit})")
        if len(description) > DESCRIPTION_MAX:
            errors.append(f"ERRO {name}: description com {len(description)} caracteres, máximo {DESCRIPTION_MAX}")
        if meta.get("disable-model-invocation") != "true":
            errors.append(f"ERRO {name}: falta `disable-model-invocation: true`")
        if not meta.get("argument-hint"):
            errors.append(f"ERRO {name}: falta `argument-hint`")
        if "superpowers:brainstorming" not in body:
            errors.append(f"ERRO {name}: o corpo não cita superpowers:brainstorming")
        if "$ARGUMENTS" in skill_text(skill_dir):
            errors.append(f"ERRO {name}: usa o marcador $ARGUMENTS")
    return errors, summary


def markdown_files(internal=False):
    """Markdown publicados. `internal` inclui docs/superpowers (design e plano)."""
    for path in sorted(ROOT.rglob("*.md")):
        parts = set(path.relative_to(ROOT).parts)
        if parts & SKIP_DIRS or (not internal and SKIP_DOCS in path.parents):
            continue
        yield path


def check_links():
    errors = []
    for path in markdown_files():
        for link in relative_links(path.read_text(encoding="utf-8")):
            if link.startswith("/"):
                errors.append(f"ERRO {path.relative_to(ROOT)}: link absoluto -> {link}")
                continue
            target = (path.parent / link.split("#")[0]).resolve()
            if not target.exists():
                errors.append(f"ERRO {path.relative_to(ROOT)}: link quebrado -> {link}")
    return errors


def check_overlap(originals_dir, only=None):
    """Nenhum trecho de NGRAM palavras igual a qualquer arquivo do curso."""
    originals = sorted(pathlib.Path(originals_dir).rglob("*.md"))
    if not originals:
        return [f"ERRO originais: nenhum .md em {originals_dir}"]
    source = {}
    for path in originals:
        for gram in ngrams(normalize(path.read_text(encoding="utf-8"))):
            source.setdefault(gram, path.name)
    errors = []
    for path in markdown_files(internal=True):
        rel = path.relative_to(ROOT)
        if only and (SKILLS / only) not in path.parents:
            continue
        shared = sorted(ngrams(normalize(path.read_text(encoding="utf-8"))) & source.keys())
        for gram in shared[:3]:
            errors.append(f"ERRO {rel}: trecho igual a {source[gram]} -> \"{gram}\"")
        if len(shared) > 3:
            errors.append(f"ERRO {rel}: mais {len(shared) - 3} trechos iguais ao curso")
    return errors


def self_test():
    assert ngrams("a b c d e f g h i", 8) == {"a b c d e f g h", "b c d e f g h i"}
    assert ngrams("a b c", 8) == set()
    assert normalize("Olá,  Mundo! `x`") == "olá mundo x"
    assert normalize("leia https://exemplo.com/a/b.md agora") == "leia agora"
    meta = frontmatter("---\nname: x\nmetadata:\n  internal: true\n---\ncorpo")
    assert meta["name"] == "x" and "internal" not in meta
    assert frontmatter("sem frontmatter") == {}
    assert relative_links("[a](b.md) [c](https://x) [d](#e)") == ["b.md"]
    assert relative_links("```\n[a](nao-conta.md)\n```") == []
    with tempfile.TemporaryDirectory() as tmp:
        skill = pathlib.Path(tmp) / "s"
        (skill / "references").mkdir(parents=True)
        (skill / "SKILL.md").write_text("abc", encoding="utf-8")
        (skill / "references" / "r.md").write_text("defgh", encoding="utf-8")
        assert skill_size(skill) == 8
    print("autoteste ok")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--only", metavar="SKILL", help="verifica só esta skill")
    parser.add_argument("--originals", metavar="DIR", help="pasta prompts/ do curso, para o teste de cópia")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return 0

    budgets = load_budgets()
    if args.only:
        names = [args.only]
    else:
        present = {p.name for p in SKILLS.iterdir() if p.is_dir()} if SKILLS.is_dir() else set()
        names = sorted(present | budgets.keys())

    errors, summaries = [], []
    for name in names:
        skill_errors, summary = check_skill(name, budgets)
        errors += skill_errors
        if summary:
            summaries.append(summary)
    if not args.only:
        errors += check_links()
    if args.originals:
        errors += check_overlap(args.originals, args.only)

    if summaries:
        print("\n".join(summaries))
    for error in errors:
        print(error)
    print(f"{len(names)} skills verificadas, {len(errors)} erros")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
