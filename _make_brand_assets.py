"""growpartnersai.co.kr 사이트용 새 엠블럼 자산 생성.

- assets/grow-partners-logo.png : 정사각 투명 심볼(1024) — 헤더 마크·파비콘·구조화데이터
- assets/growpartners-og.png    : SNS 공유 카드 1200x630 (엠블럼 + GROW PARTNERS)
"""
import pathlib

import numpy as np
from PIL import Image, ImageDraw, ImageFont

SITE = pathlib.Path("/workspace/work/grow-partners/pages-deploy")
ASSETS = SITE / "assets"
SYM = Image.open("/workspace/work/cards/emblem/growpartners-emblem-v2-symbol.png").convert("RGBA")
FONT_REG = "/workspace/work/contract/fonts/NotoSansKR-Regular.ttf"
FONT_BOLD = "/workspace/work/contract/fonts/NotoSansKR-Bold.ttf"


def square_logo(size=1024, margin=0.10):
    """심볼을 정사각 캔버스 가운데에 여백 두고 배치(투명 배경)."""
    inner = int(size * (1 - 2 * margin))
    h = inner
    w = round(inner * SYM.width / SYM.height)
    s = SYM.resize((w, h), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(s, ((size - w) // 2, (size - h) // 2), s)
    return canvas


def plate(w, h, seed=20261212):
    """명함 E1과 같은 빛결의 샴페인 바탕."""
    xs = (np.arange(w) + 0.5) / w
    ys = (np.arange(h) + 0.5) / h
    X, Y = np.meshgrid(xs, ys)
    rx = np.where(X < 0.44, 0.54, 0.66)
    t = np.clip(0.74 * (np.abs(X - 0.44) / rx) ** 0.85 + 0.30 * Y ** 1.5, 0, 1)
    stops = [(0.00, (250, 246, 235)), (0.18, (247, 240, 222)), (0.38, (243, 232, 205)),
             (0.62, (237, 223, 189)), (0.85, (231, 214, 176)), (1.00, (226, 207, 164))]
    out = np.zeros((h, w, 3), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        f = (t[m] - p0) / (p1 - p0)
        for ch in range(3):
            out[..., ch][m] = c0[ch] + (c1[ch] - c0[ch]) * f
    out[t < stops[0][0]] = stops[0][1]
    out[t > stops[-1][0]] = stops[-1][1]
    rng = np.random.default_rng(seed)
    out += rng.uniform(-0.6, 0.6, out.shape)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGB")


def tracked(draw, xy, text, font, fill, track=0):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + track


def og_card(path, W=1200, H=630):
    img = plate(W, H)
    # 오른쪽에 크게 심볼, 왼쪽에 상호
    sym_h = int(H * 0.52)
    sym_w = round(sym_h * SYM.width / SYM.height)
    s = SYM.resize((sym_w, sym_h), Image.LANCZOS)
    img.paste(s, (W - sym_w - 110, (H - sym_h) // 2 + 6), s)

    d = ImageDraw.Draw(img)
    ink = (26, 24, 21)
    soft = (78, 70, 54)
    f_mark = ImageFont.truetype(FONT_REG, 62)
    f_sub = ImageFont.truetype(FONT_REG, 30)
    f_kr = ImageFont.truetype(FONT_BOLD, 34)

    tracked(d, (110, 196), "GROW PARTNERS", f_mark, ink, track=6)
    d.text((112, 286), "자영업자를 위한 AI 마케팅 대행", font=f_kr, fill=soft)
    d.text((112, 336), "플레이스 · 블로그 · 릴스 · 파워링크", font=f_sub, fill=soft)
    d.rectangle([112, 404, 112 + 96, 410], fill=(199, 160, 62))
    d.text((112, 438), "growpartnersai.co.kr", font=f_sub, fill=ink)
    img.save(path, optimize=True)
    return path


if __name__ == "__main__":
    sq = square_logo()
    sq.save(ASSETS / "grow-partners-logo.png", optimize=True)
    sq.resize((512, 512), Image.LANCZOS).save(ASSETS / "growpartners-emblem-512.png", optimize=True)
    print("logo", sq.size)
    og_card(ASSETS / "growpartners-og.png")
    print("og ok")
