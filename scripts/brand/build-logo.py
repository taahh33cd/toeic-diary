"""scripts/brand/build-logo.py — nguồn hình duy nhất của logo TOEIC Diary.

    pip install fonttools brotli
    python3 scripts/brand/build-logo.py && node scripts/brand/rasterize.mjs

Sinh ra:
  lib/brand/logo-art.ts               dữ liệu node SVG cho React và next/og (Satori)
  public/brand/toeic-diary-*.svg      B1 (mark), V2 (logo ngang), V3 (huy hiệu)
  public/icon.svg, icon-maskable.svg  icon app

Chữ được đổi thành path từ font trong app/fonts/, nên logo hiện đúng ở máy
không có Lora. Spec: docs/superpowers/specs/2026-12-15-logo-toeic-diary-design.md
"""
import json
import pathlib
import re

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONTS = ROOT / "app" / "fonts"
TERRA, TERRA_DARK, TERRA_LIGHT = "#C4622D", "#B05525", "#E8885C"
INK, CREAM, RULE = "#2C1E0F", "#FFFDF6", "#DDD0C0"
OUTLINE = "currentColor"  # renderArt() thay bằng màu thật theo nền


def num(v: float) -> str:
    return f"{v:.2f}".rstrip("0").rstrip(".")


class Font:
    def __init__(self, file: str):
        self.tt = TTFont(FONTS / file)
        self.glyphs = self.tt.getGlyphSet()
        self.cmap = self.tt.getBestCmap()
        self.upm = self.tt["head"].unitsPerEm
        self.hmtx = self.tt["hmtx"]

    def width(self, text: str, size: float, spacing: float = 0) -> float:
        adv = sum(self.hmtx[self.cmap[ord(c)]][0] for c in text) * size / self.upm
        return adv + spacing * (len(text) - 1)

    def path(self, text: str, size: float, x: float, baseline: float, spacing: float = 0) -> str:
        """Outline của `text`, bắt đầu tại x, chân chữ tại baseline (không kerning)."""
        s = size / self.upm
        out = []
        for c in text:
            name = self.cmap[ord(c)]
            pen = SVGPathPen(self.glyphs, ntos=num)
            self.glyphs[name].draw(TransformPen(pen, (s, 0, 0, -s, x, baseline)))
            out.append(pen.getCommands())
            x += self.hmtx[name][0] * s + spacing
        return "".join(out)


LORA = Font("Lora-700.woff2")
LORA_I = Font("Lora-700-italic.woff2")
VN = Font("BeVietnamPro-700.woff2")


def rect(**a):
    return {"tag": "rect", "attrs": a}


def path(d, **a):
    return {"tag": "path", "attrs": {"d": d, **a}}


ROUND = {"fill": "none", "strokeLinecap": "round", "strokeLinejoin": "round"}


def book_b1(arrow_w: float, rules: bool, outline=OUTLINE):
    nodes = [
        rect(x=8, y=13, width=40, height=46, rx=5, fill=CREAM),
        path("M13 13H19V59H13A5 5 0 0 1 8 54V18A5 5 0 0 1 13 13Z", fill=TERRA),
        rect(x=8, y=13, width=40, height=46, rx=5, fill="none", stroke=outline, strokeWidth=3),
    ]
    if rules:
        nodes.append(path("M25 22H40M25 28H35", stroke=RULE, strokeWidth=2.5, strokeLinecap="round"))
    nodes += [
        path("M25 50L31 43L36 46L54 13", stroke=TERRA, strokeWidth=arrow_w, **ROUND),
        path("M46.6 16.6L54 13L54.8 21.2", stroke=TERRA, strokeWidth=arrow_w, **ROUND),
    ]
    return nodes


def art(w, h, nodes):
    return {"viewBox": f"0 0 {w} {h}", "width": w, "height": h, "nodes": nodes}


B1 = art(64, 64, book_b1(3.5, rules=True))
B1_SMALL = art(64, 64, book_b1(4.8, rules=False))

toeic_x = 38
diary_x = toeic_x + LORA.width("TOEIC ", 26)
V2 = art(280, 104, [
    rect(x=6, y=24, width=240, height=70, rx=8, fill=CREAM),
    path("M14 24H26V94H14A8 8 0 0 1 6 86V32A8 8 0 0 1 14 24Z", fill=TERRA),
    rect(x=6, y=24, width=240, height=70, rx=8, fill="none", stroke=OUTLINE, strokeWidth=5),
    path(LORA.path("TOEIC", 26, toeic_x, 68), fill=INK),
    path(LORA_I.path("Diary", 26, diary_x, 68), fill=TERRA_DARK),
    path("M206 80L214 72L221 77L262 14", stroke=TERRA, strokeWidth=5.5, **ROUND),
    path("M251.6 17.7L262 14L261.9 25", stroke=TERRA, strokeWidth=5.5, **ROUND),
])


def transformed(nodes, t):
    return [{"tag": n["tag"], "attrs": {**n["attrs"], "transform": t}} for n in nodes]


def centered(font, text, size, cx, baseline, spacing=0):
    return font.path(text, size, cx - font.width(text, size, spacing) / 2, baseline, spacing)


V3 = art(120, 120, [
    rect(width=120, height=120, rx=26, fill=INK),
    *transformed(book_b1(4.8, rules=False, outline=CREAM), "translate(31 6) scale(0.9)"),
    path(centered(VN, "TOEIC", 12, 60, 82, spacing=2.5), fill=CREAM),
    path(centered(LORA_I, "Diary", 23, 60, 105), fill=TERRA_LIGHT),
])


# V1: sổ đứng, tên in trên bìa, mũi tên bứt ra góc — dùng làm icon app
V1 = art(124, 144, [
    rect(x=8, y=22, width=96, height=112, rx=8, fill=CREAM),
    path("M16 22H28V134H16A8 8 0 0 1 8 126V30A8 8 0 0 1 16 22Z", fill=TERRA),
    rect(x=8, y=22, width=96, height=112, rx=8, fill="none", stroke=OUTLINE, strokeWidth=5),
    path("M46 86H86", stroke=RULE, strokeWidth=3, strokeLinecap="round"),
    path(centered(VN, "TOEIC", 13, 66, 104, spacing=2.5), fill=INK),
    path(centered(LORA_I, "Diary", 22, 66, 122), fill=TERRA_DARK),
    path("M40 72L51 60L60 66L114 10", stroke=TERRA, strokeWidth=7, **ROUND),
    path("M100.3 12.7L114 10L111.8 23.8", stroke=TERRA, strokeWidth=7, **ROUND),
])


# ── xuất file ────────────────────────────────────────────────────────────────
def kebab(k: str) -> str:
    return re.sub(r"[A-Z]", lambda m: "-" + m.group(0).lower(), k)


def svg_nodes(nodes, outline: str) -> str:
    out = []
    for n in nodes:
        attrs = " ".join(
            f'{kebab(k)}="{outline if v == OUTLINE else (num(v) if isinstance(v, float) else v)}"'
            for k, v in n["attrs"].items()
        )
        out.append(f"<{n['tag']} {attrs}/>")
    return "\n  ".join(out)


def svg_file(a, outline=INK, size=None) -> str:
    w, h = size or (a["width"], a["height"])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{a["viewBox"]}" width="{w}" height="{h}">\n'
            f'  {svg_nodes(a["nodes"], outline)}\n</svg>\n')


def icon_file(full_bleed: bool, ratio: float, rx: int = 112) -> str:
    scale = 512 * ratio / 64
    off = num((512 - 64 * scale) / 2)
    bg = rect(width=512, height=512, fill=INK) if full_bleed else rect(width=512, height=512, rx=rx, fill=INK)
    mark = transformed(B1_SMALL["nodes"], f"translate({off} {off}) scale({num(scale)})")
    return svg_file(art(512, 512, [bg, *mark]), outline=CREAM)


def write(rel: str, text: str):
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")
    print("wrote", rel)


write("public/brand/toeic-diary-mark.svg", svg_file(B1, size=(512, 512)))
write("public/brand/toeic-diary-logo.svg", svg_file(V2, size=(840, 312)))
write("public/brand/toeic-diary-badge.svg", svg_file(V3, size=(512, 512)))
def v1_icon(full_bleed: bool, height_ratio: float) -> str:
    """Ô espresso 512 với V1 ở giữa, cao `height_ratio` cạnh ô.
    Maskable: nền phủ kín, V1 nhỏ lại để nằm trong vùng an toàn (vòng tròn 80%)."""
    s = 512 * height_ratio / V1["height"]
    ox, oy = num((512 - V1["width"] * s) / 2), num((512 - V1["height"] * s) / 2)
    bg = f'<rect width="512" height="512" fill="{INK}"/>' if full_bleed else f'<rect width="512" height="512" rx="112" fill="{INK}"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n'
            f'  {bg}\n  <g transform="translate({ox} {oy}) scale({num(s)})">\n  {svg_nodes(V1["nodes"], CREAM)}\n  </g>\n</svg>\n')


# Icon app (màn hình chính điện thoại): V1 có chữ. Favicon (tab trình duyệt): cuốn sổ không chữ.
write("public/icon-app.svg", v1_icon(full_bleed=False, height_ratio=0.82))
write("public/icon-maskable.svg", v1_icon(full_bleed=True, height_ratio=0.66))
write("public/brand/toeic-diary-book.svg", svg_file(V1, size=(496, 576)))
write("public/icon.svg", icon_file(full_bleed=False, ratio=0.98, rx=88))
# Favicon 16–48px: biểu tượng gần chạm mép ô để mũi tên còn nhận ra được
write("public/brand/toeic-diary-favicon.svg", icon_file(full_bleed=False, ratio=0.98, rx=88))

TS_HEAD = '''// GENERATED by scripts/brand/build-logo.py — do not edit.
// Logo TOEIC Diary: B1 (biểu tượng), B1_SMALL (≤ 64px), V1 (sổ đứng có chữ — icon app), V2 (logo ngang), V3 (huy hiệu).

export type ArtNode = { tag: "path" | "rect"; attrs: Record<string, string | number> };
export type LogoArt = { viewBox: string; width: number; height: number; nodes: ArtNode[] };
/** Giá trị giữ chỗ cho màu viền; renderArt() thay bằng màu hợp với nền. */
export const OUTLINE = "currentColor";
'''
body = "\n".join(f"export const {n}: LogoArt = {json.dumps(a, ensure_ascii=False)};"
                 for n, a in [("B1", B1), ("B1_SMALL", B1_SMALL), ("V1", V1), ("V2", V2), ("V3", V3)])
write("lib/brand/logo-art.ts", TS_HEAD + "\n" + body + "\n")
