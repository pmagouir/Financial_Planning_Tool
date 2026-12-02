#!/usr/bin/env python3
"""verify_anchors.py — deterministic gate for research evidence anchors.

Every research finding in studio/research/ cites anchors: a frozen local copy of the
source plus a verbatim quote of 25 words or fewer (source-freezer protocol). This script
proves the quote is really in the frozen text, so a citation can never rest on a
paraphrase, a search snippet, or a memory.

Usage:
    python3 studio/.verification/verify_anchors.py <anchors.json | dir> [...] [--json]

Anchor file shape:
    {"domain": "slug", "anchors": [{
        "id": "E1",
        "cached_path": "/abs/path/to/frozen.md",   # "" only when level == "unfrozen"
        "source_url": "https://…",
        "fetched_at": "2026-12-01T…Z",
        "tier": 2,                                  # 1–5, studio/VERIFICATION.md
        "level": "full-text",                       # full-text | section-read | abstract-only | unfrozen
        "quote": "verbatim, contiguous, <= 25 words",
        "supports": "F3, RET-12",
        "original_path": "studio/evidence/files/…pdf",   # optional frozen original
        "sha256": "…"                                     # optional, of original_path
    }]}

Levels (honest labeling of how much of the source was read):
    full-text      the whole frozen file was read, first line to last
    section-read   a very long report: its summary plus the complete cited section(s) were read
    abstract-only  paywalled: only the legitimately open abstract/summary was read
    unfrozen       read through a tool that keeps no local original; cannot carry a standard alone

Matching is insensitive to whitespace runs, typographic quotes/dashes, Markdown
emphasis/link syntax, and letter case — nothing else. Exit 0 = no FAIL, 1 = any FAIL.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

MAX_WORDS = 25
LEVELS = {"full-text", "section-read", "abstract-only", "unfrozen"}
REQUIRED = ("id", "cached_path", "source_url", "fetched_at", "tier", "level", "quote", "supports")

_SWAPS = {
    "\u201c": '"', "\u201d": '"', "\u201e": '"', "\u00ab": '"', "\u00bb": '"',
    "\u2018": "'", "\u2019": "'", "\u201a": "'",
    "\u2013": "-", "\u2014": "-", "\u2212": "-", "\u2010": "-", "\u2011": "-",
    "\u00a0": " ", "\u00ad": "", "\u200b": "",
}


def norm(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    for a, b in _SWAPS.items():
        text = text.replace(a, b)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text)  # [label](url) -> label
    text = re.sub(r"\\([^\w\s])", r"\1", text)  # markdown escapes: \- \* \$
    text = re.sub(r"[*_`]", "", text)  # emphasis / code marks
    text = re.sub(r"\s+", " ", text).strip()
    return text.lower()


def frontmatter_url(raw: str) -> str | None:
    if not raw.startswith("---"):
        return None
    end = raw.find("\n---", 3)
    if end == -1:
        return None
    m = re.search(r"^source_url:\s*(.+)$", raw[3:end], re.MULTILINE)
    return m.group(1).strip().strip("'\"") if m else None


def bare(url: str) -> str:
    url = re.sub(r"^https?://web\.archive\.org/web/\d+[a-z_]*/", "", url.strip())
    url = re.sub(r"^https?://(www\.)?", "", url)
    return url.rstrip("/").lower()


def check(anchor: dict, repo_root: Path) -> tuple[str, str]:
    """-> (status, detail). status in PASS | WARN | UNFROZEN | FAIL"""
    missing = [k for k in REQUIRED if k not in anchor]
    if missing:
        return "FAIL", f"missing fields: {', '.join(missing)}"
    level = anchor["level"]
    if level not in LEVELS:
        return "FAIL", f"level must be one of {sorted(LEVELS)}, got {level!r}"
    if anchor["tier"] not in (1, 2, 3, 4, 5):
        return "FAIL", f"tier must be 1-5, got {anchor['tier']!r}"
    quote = str(anchor["quote"]).strip()
    if not quote:
        return "FAIL", "empty quote"
    words = len(quote.split())
    if words > MAX_WORDS:
        return "FAIL", f"quote is {words} words (max {MAX_WORDS})"
    if "..." in quote or "\u2026" in quote:
        return "FAIL", "quote contains an ellipsis; quotes must be contiguous"

    if level == "unfrozen":
        return "UNFROZEN", "read through a non-freezing tool; needs a frozen corroborating source"

    raw_path = str(anchor["cached_path"]).strip()
    if not raw_path:
        return "FAIL", "cached_path is empty but level is not 'unfrozen'"
    path = Path(raw_path).expanduser()
    if not path.is_absolute():
        path = repo_root / path
    if not path.is_file():
        return "FAIL", f"cached file not found: {path}"
    raw = path.read_text(encoding="utf-8", errors="replace")
    if norm(quote) not in norm(raw):
        return "FAIL", "quote not found verbatim in the frozen text"

    warns = []
    fm_url = frontmatter_url(raw)
    if fm_url and bare(fm_url) != bare(str(anchor["source_url"])):
        warns.append(f"source_url differs from cache frontmatter ({fm_url})")
    orig, sha = anchor.get("original_path"), anchor.get("sha256")
    if orig and sha:
        op = Path(str(orig)).expanduser()
        if not op.is_absolute():
            op = repo_root / op
        if not op.is_file():
            return "FAIL", f"original_path not found: {op}"
        digest = hashlib.sha256(op.read_bytes()).hexdigest()
        if not digest.startswith(str(sha).lower()):
            return "FAIL", f"sha256 mismatch for {op.name} (actual {digest[:16]}…)"
    return ("WARN", "; ".join(warns)) if warns else ("PASS", "")


def main(argv: list[str]) -> int:
    as_json = "--json" in argv
    targets = [a for a in argv if not a.startswith("--")]
    if not targets:
        print(__doc__)
        return 2
    repo_root = Path(__file__).resolve().parents[2]
    files: list[Path] = []
    for t in targets:
        p = Path(t)
        files.extend(sorted(p.glob("*.json")) if p.is_dir() else [p])

    totals = {"PASS": 0, "WARN": 0, "UNFROZEN": 0, "FAIL": 0}
    report = []
    for f in files:
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            anchors = data["anchors"]
        except Exception as e:  # malformed file is itself a failure
            totals["FAIL"] += 1
            report.append({"file": str(f), "id": "-", "status": "FAIL", "detail": f"unreadable anchors file: {e}"})
            continue
        seen: set[str] = set()
        for a in anchors:
            status, detail = check(a, repo_root)
            aid = str(a.get("id", "?"))
            if aid in seen:
                status, detail = "FAIL", f"duplicate anchor id {aid}"
            seen.add(aid)
            totals[status] += 1
            report.append({"file": f.name, "id": aid, "status": status, "detail": detail})

    if as_json:
        print(json.dumps({"totals": totals, "results": report}, indent=2))
    else:
        for r in report:
            if r["status"] != "PASS":
                print(f"[{r['status']:8}] {r['file']} {r['id']}: {r['detail']}")
        print(
            f"\n{totals['PASS']} pass, {totals['WARN']} warn, {totals['UNFROZEN']} unfrozen, "
            f"{totals['FAIL']} FAIL across {len(files)} file(s)"
        )
    return 1 if totals["FAIL"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
