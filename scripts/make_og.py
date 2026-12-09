#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Casefile 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (244, 241, 234)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (213, 207, 194)
NAVY = (44, 42, 68)
SIGNAL = (74, 59, 107)
GREEN = (28, 92, 70)
AMBER = (125, 98, 8)
TRACK = (228, 223, 212)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Casefile">\n'
    '<rect width="64" height="64" rx="13" fill="#2c2a44"/>\n'
    '<path d="M12 20h16l4 5h20v23a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="none" stroke="#f3f0e7" stroke-width="3" stroke-linejoin="round"/>\n'
    '<path d="M20 35h24M20 41h16" stroke="#a99ec8" stroke-width="3" stroke-linecap="round"/>\n'
    '</svg>\n'
)


def icons() -> None:
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        d.polygon([(12 * s, 20 * s), (28 * s, 20 * s), (32 * s, 25 * s), (52 * s, 25 * s),
                   (52 * s, 48 * s), (12 * s, 48 * s)], outline=(243, 240, 231), width=max(1, int(3 * s)))
        d.line([20 * s, 35 * s, 44 * s, 35 * s], fill=(169, 158, 200), width=max(1, int(3 * s)))
        d.line([20 * s, 41 * s, 36 * s, 41 * s], fill=(169, 158, 200), width=max(1, int(3 * s)))
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(236, 232, 223), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(236, 232, 223), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    d.polygon([(74, 78), (88, 78), (91, 82), (107, 82), (107, 98), (74, 98)], outline=(243, 240, 231), width=3)
    d.line([80, 89, 101, 89], fill=(169, 158, 200), width=3)
    d.text((136, 50), "Casefile", font=serif_b(40), fill=INK)
    d.text((138, 106), "기록물철 편철 점검 · records filing compliance", font=sans(17), fill=MUT)

    d.text((64, 168), "이 철은", font=serif_b(52), fill=INK)
    d.text((64, 234), "제대로 묶였는가", font=serif_b(52), fill=INK)
    d.text((64, 330), "철명·편철 원칙·건번호·건명·보존기간·접근권한을", font=sans(22), fill=INK2)
    d.text((64, 366), "여덟 신호로 판정하고, 어긋난 철과 건을 짚습니다.", font=sans(22), fill=INK2)

    d.rounded_rectangle([742, 128, 1142, 512], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((770, 152), "표본 · 한빛공원관리공단 2025년", font=sans_b(19), fill=INK)
    d.rounded_rectangle([770, 188, 846, 266], radius=12, fill=(253, 246, 227), outline=AMBER, width=2)
    d.text((794, 206), "C", font=serif_b(40), fill=AMBER)
    d.text((866, 196), "63.4", font=serif_b(50), fill=NAVY)
    d.text((1004, 224), "/ 100", font=mono(21), fill=FAINT)

    bars = [("2025-기록-001", 0.75, "mid"), ("2025-기록-002", 0.57, "bad"), ("2025-4-1", 0.75, "mid")]
    y = 300
    for label, ratio, kind in bars:
        d.text((770, y - 2), label, font=mono(14), fill=MUT)
        L, R = 770, 1108
        d.rounded_rectangle([L, y + 20, R, y + 29], radius=4, fill=TRACK)
        col = SIGNAL if kind == "bad" else AMBER if kind == "mid" else GREEN
        d.rounded_rectangle([L, y + 20, L + int((R - L) * min(1, ratio)), y + 29], radius=4, fill=col)
        y += 56
    d.text((770, 474), "철명 6.2/15 · 편철 2.5/15 · 지적 15건", font=sans(15), fill=MUT)
    d.text((64, 536), "changgi.github.io/casefile · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")
