#!/usr/bin/env python3
"""Check Gameshow's source-level design constraints, not WCAG conformance."""
from __future__ import annotations

import argparse
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
THEME = Path("wp-content/themes/gameshow")
DS = THEME / "design-system"
CSS = ("tokens.css", "themes.css", "components.css", "layouts.css")
LAB = Path("tools/design-lab/index.html")
COMMENT = re.compile(r"/\*.*?\*/", re.S)
INLINE_STYLE = re.compile(r"""\bstyle\s*=|<style\b""", re.I)
STRING = re.compile(r"""(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')""")
DECL = re.compile(r"(?:^|[;{])\s*(?:--)?[a-z][a-z0-9-]*\s*:\s*([^;{}]+)", re.I)
HEX = re.compile(r"(?<![\w#-])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})(?![\w-])", re.I)
COLOR_FN = re.compile(r"(?<![-\w])(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color)\s*\(", re.I)


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.noindex = False
        self.ids: list[str] = []
        self.anchors: list[str] = []
        self.styles: list[str] = []
        self.scripts: list[str] = []
        self.inline = False

    def handle_starttag(self, tag, items):
        attrs = dict(items)
        self.inline |= "style" in attrs or tag == "style" or (tag == "script" and not attrs.get("src"))
        if tag == "html":
            self.lang = attrs.get("lang") or ""
        if tag == "meta" and (attrs.get("name") or "").lower() == "robots":
            self.noindex |= "noindex" in re.split(r"[,\s]+", (attrs.get("content") or "").lower())
        if attrs.get("id"):
            self.ids.append(attrs["id"])
        if tag == "a" and (attrs.get("href") or "").startswith("#"):
            self.anchors.append(unquote(attrs["href"][1:]))
        if tag == "link" and "stylesheet" in (attrs.get("rel") or "").lower().split():
            self.styles.append(attrs.get("href") or "")
        if tag == "script" and attrs.get("src"):
            self.scripts.append(attrs["src"])


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def audit(root: Path) -> list[str]:
    errors = []
    theme = root / THEME
    ds = root / DS
    lab = root / LAB
    declared = {ds / name for name in CSS}
    metadata = theme / "style.css"
    for required in sorted(declared | {metadata, lab, lab.with_name("lab.js")}):
        if not required.is_file():
            errors.append(f"arquivo obrigatório ausente: {required.relative_to(root)}")
    if metadata.is_file():
        raw = read(metadata)
        if not re.search(r"(?im)^\s*Theme Name\s*:\s*\S", raw):
            errors.append("style.css: metadado Theme Name ausente")
        if COMMENT.sub("", raw).strip():
            errors.append("style.css: mantenha apenas metadados; mova o CSS ao design-system/")
    for path in sorted(set(theme.rglob("*.css")) | set(lab.parent.rglob("*.css"))):
        if path not in declared | {metadata}:
            errors.append(f"CSS fora da fonte canônica: {path.relative_to(root)}")
    for path in sorted(declared):
        if not path.is_file():
            continue
        raw = COMMENT.sub("", read(path))
        if re.search(r"(?i)@import\b", raw):
            errors.append(f"{path.name}: carregue as camadas explicitamente; não use @import")
        if path.name not in {"tokens.css", "themes.css"}:
            for match in DECL.finditer(raw):
                value = STRING.sub("", match.group(1))
                if HEX.search(value) or COLOR_FN.search(value):
                    line = raw.count("\n", 0, match.start(1)) + 1
                    errors.append(f"{path.name}:{line}: cor literal fora de tokens.css/themes.css")
                if re.search(r"(?<![\w-])(?:-?(?:\d*\.\d+|\d+)(?:px|rem|em|vw|vh|ch|deg|ms))(?![\w-])", value):
                    line = raw.count("\n", 0, match.start(1)) + 1
                    errors.append(f"{path.name}:{line}: dimensão literal fora da camada de tokens")
                if re.search(r"(?i)(?:https?:|url\s*\()", value):
                    errors.append(f"{path.name}: referência de recurso não autorizada; avalie sua origem")
    next_level = (ds / "layouts.css")
    if next_level.is_file():
        visual = read(next_level)
        marker = "/* Next Level:"
        if marker not in visual:
            errors.append("Next Level: mapa canônico de layout ausente")
        else:
            scoped = COMMENT.sub("", visual.split(marker, 1)[1])
            for clause in re.findall(r"@media\s*\(([^)]+)\)", scoped):
                widths = re.findall(r"(\d+)px", clause)
                if widths and any(n not in {"768", "1024", "1440"} for n in widths):
                    errors.append(f"Next Level: breakpoint não oficial: {clause}")
    fonts = ds / "fonts"
    if fonts.is_dir():
        expected_fonts = {"inter-400-800.woff2", "barlow-condensed-700.woff2", "barlow-condensed-800.woff2"}
        if {p.name for p in fonts.glob("*.woff2")} != expected_fonts:
            errors.append("Next Level: conjunto WOFF2 fora da lista revisada")
        if any(not (fonts / p).read_bytes().startswith(b"wOF2") for p in expected_fonts if (fonts/p).exists()):
            errors.append("Next Level: arquivo de fonte incompatível")
    for path in sorted(theme.rglob("*.php")):
        raw = read(path)
        if INLINE_STYLE.search(raw) or re.search(r"\bwp_add_inline_style\s*\(", raw):
            errors.append(f"{path.relative_to(root)}: apresentação inline no código do tema")
    if lab.is_file():
        catalog = Catalog()
        catalog.feed(read(lab))
        if catalog.lang.lower() != "pt-br":
            errors.append("Design Lab: use lang=pt-BR")
        if not catalog.noindex:
            errors.append("Design Lab: meta robots noindex ausente")
        if catalog.inline:
            errors.append("Design Lab: estilo ou script inline")
        targets = []
        for href in catalog.styles:
            url = urlsplit(href)
            if url.scheme or url.netloc or url.query or url.fragment or url.path.startswith("/"):
                errors.append(f"Design Lab: stylesheet não é uma camada relativa canônica: {href}")
                continue
            targets.append((lab.parent / unquote(url.path)).resolve())
        if targets != [ds / name for name in CSS]:
            errors.append("Design Lab: carregue tokens, temas, componentes e layouts, nessa ordem, uma vez")
        script = catalog.scripts
        expected_scripts = ["../../wp-content/themes/gameshow/design-system/theme.js", "lab.js"]
        if script != expected_scripts or not (ds / "theme.js").is_file():
            errors.append("Design Lab: carregue só o controlador canônico de tema e lab.js")
        if len(catalog.ids) != len(set(catalog.ids)):
            errors.append("Design Lab: IDs HTML repetidos")
        for hook in ("ds-direction", "ds-page", "ds-content"):
            if hook not in catalog.ids:
                errors.append(f"Design Lab: controle ou área obrigatória ausente: #{hook}")
        for fragment in sorted(set(catalog.anchors) - set(catalog.ids)):
            errors.append(f"Design Lab: âncora sem destino: #{fragment}")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT, help="checkout alternativo para o mesmo contrato")
    args = parser.parse_args()
    errors = audit(args.root.resolve())
    if errors:
        for error in errors:
            print(f"ERRO: {error}")
        raise SystemExit(1)
    print("Design System: CSS canônico, templates e catálogo passaram nas verificações estáticas.")


if __name__ == "__main__":
    main()
