#!/usr/bin/env python3
"""Images du jeu : décor pixel art, portrait, icônes et écrans de démarrage Android.

Usage : python3 scripts/leonardo/generate-art.py [--portrait mon_image.png]
Sans option, le portrait du jeu (scripts/leonardo/portrait.png) est utilisé. Avec --portrait,
une autre image (PNG à fond transparent) devient le portrait, l'icône et l'écran de démarrage.
Nécessite Pillow.
"""
import argparse
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "apps/web/public/leonardo"
RES = ROOT / "android/app/src/main/res"
random.seed(1452)

PORTRAIT = Path(__file__).resolve().parent / "portrait.png"
# Visage du portrait fourni, repris en médaillon pour l'icône et le démarrage.
FACE_BOX = (16, 0, 86, 70)


def room():
    w, h = 240, 180
    img = Image.new("RGBA", (w, h), (74, 46, 29, 255))
    d = ImageDraw.Draw(img)
    # mur de plâtre moucheté
    for _ in range(2600):
        x, y = random.randrange(w), random.randrange(h)
        d.point((x, y), fill=random.choice([(82, 52, 33), (66, 40, 26), (90, 58, 36)]))
    # poutres
    d.rectangle([0, 0, w, 12], fill=(40, 23, 14))
    for x in range(8, w, 38):
        d.rectangle([x, 0, x + 9, 17], fill=(58, 34, 20))
        d.line([(x, 17), (x + 9, 17)], fill=(25, 14, 9))
    # fenêtre en arche sur les collines
    d.ellipse([22, 24, 80, 82], fill=(150, 104, 66))
    d.rectangle([22, 53, 80, 112], fill=(150, 104, 66))
    sky = Image.new("RGBA", (w, h))
    s = ImageDraw.Draw(sky)
    for i, color in enumerate([(92, 112, 140), (122, 132, 148), (170, 146, 136), (218, 164, 112), (242, 190, 112), (250, 214, 138)]):
        s.rectangle([0, 28 + i * 11, w, 39 + i * 11], fill=color)
    s.ellipse([55, 66, 67, 78], fill=(255, 236, 170))
    s.polygon([(20, 90), (34, 78), (50, 86), (66, 76), (84, 88), (84, 112), (20, 112)], fill=(104, 112, 92))
    s.polygon([(20, 99), (40, 88), (58, 99), (84, 93), (84, 112), (20, 112)], fill=(70, 82, 54))
    for x, top in ((33, 80), (39, 86), (71, 82)):
        s.polygon([(x, top), (x + 3, top + 9), (x + 2, top + 19), (x - 2, top + 19), (x - 3, top + 9)], fill=(34, 50, 34))
    mask = Image.new("L", (w, h), 0)
    m = ImageDraw.Draw(mask)
    m.ellipse([27, 29, 75, 77], fill=255)
    m.rectangle([27, 53, 75, 107], fill=255)
    img.paste(sky, (0, 0), mask)
    d.line([(51, 29), (51, 107)], fill=(54, 32, 20), width=2)
    d.line([(27, 66), (75, 66)], fill=(54, 32, 20), width=2)
    d.rectangle([18, 108, 84, 114], fill=(172, 124, 80))
    d.rectangle([18, 115, 84, 117], fill=(36, 21, 13))
    # étagères, livres et fioles
    for y in (58, 94):
        d.rectangle([166, y, 232, y + 4], fill=(124, 80, 46))
        d.rectangle([166, y + 5, 232, y + 6], fill=(36, 21, 13))
        x = 169
        while x < 214:
            bw, bh = random.randint(3, 6), random.randint(13, 22)
            color = random.choice([(120, 44, 34), (52, 70, 58), (150, 112, 60), (62, 50, 78), (96, 62, 38)])
            d.rectangle([x, y - bh, x + bw, y - 1], fill=color, outline=(34, 20, 13))
            d.line([(x + 1, y - bh + 3), (x + bw - 1, y - bh + 3)], fill=(212, 180, 112))
            x += bw + 1
        for jx, color in ((218, (66, 104, 152)), (227, (130, 150, 96))):
            d.rectangle([jx - 1, y - 12, jx + 1, y - 9], fill=(150, 120, 90))
            d.ellipse([jx - 4, y - 10, jx + 4, y - 1], fill=color, outline=(34, 20, 13))
            d.point((jx - 2, y - 7), fill=(230, 230, 220))
    # aile de bois et de toile suspendue
    d.line([(112, 12), (112, 28)], fill=(200, 170, 120))
    d.line([(146, 12), (140, 24)], fill=(200, 170, 120))
    d.polygon([(88, 40), (112, 28), (140, 24), (164, 34), (150, 38), (142, 48), (130, 38), (120, 50), (110, 40), (98, 50)], fill=(178, 148, 104))
    d.line([(88, 40), (112, 28), (140, 24), (164, 34)], fill=(78, 46, 26), width=2)
    for end in ((98, 50), (120, 50), (142, 48)):
        d.line([(128, 26), end], fill=(100, 62, 34))
    # feuillets épinglés : engrenage et spirale
    d.polygon([(176, 112), (204, 110), (206, 140), (178, 142)], fill=(220, 196, 144))
    d.ellipse([182, 116, 200, 134], outline=(110, 70, 42))
    d.ellipse([188, 122, 194, 128], outline=(110, 70, 42))
    for dx, dy in ((0, -11), (0, 11), (-11, 0), (11, 0), (8, 8), (-8, -8), (8, -8), (-8, 8)):
        d.line([(191 + dx * .75, 125 + dy * .75), (191 + dx, 125 + dy)], fill=(110, 70, 42))
    d.point((190, 113), fill=(150, 40, 30))
    d.polygon([(32, 122), (60, 124), (58, 144), (30, 142)], fill=(206, 180, 128))
    for r in (3, 6, 9):
        d.arc([45 - r, 133 - r, 45 + r, 133 + r], 20 * r, 20 * r + 270, fill=(110, 70, 42))
    # table
    d.rectangle([0, 150, w, h], fill=(100, 62, 35))
    d.rectangle([0, 150, w, 153], fill=(158, 106, 62))
    d.rectangle([0, 164, w, 166], fill=(60, 36, 21))
    for _ in range(120):
        x, y = random.randrange(w), random.randrange(155, h)
        d.line([(x, y), (x + random.randint(2, 9), y)], fill=(80, 48, 28))
    # chandelle
    cx = 196
    d.ellipse([cx - 9, 147, cx + 9, 153], fill=(150, 112, 54), outline=(40, 24, 14))
    d.rectangle([cx - 3, 128, cx + 3, 149], fill=(232, 216, 176))
    d.line([(cx - 3, 128), (cx - 3, 149)], fill=(180, 160, 120))
    d.polygon([(cx, 115), (cx + 3, 122), (cx, 127), (cx - 3, 122)], fill=(255, 168, 56))
    d.polygon([(cx, 119), (cx + 2, 123), (cx, 126), (cx - 2, 123)], fill=(255, 240, 170))
    # pot bleu, encrier, rouleaux
    d.polygon([(52, 140), (66, 140), (69, 146), (66, 156), (52, 156), (49, 146)], fill=(52, 84, 140), outline=(30, 18, 12))
    d.rectangle([54, 137, 64, 140], fill=(150, 110, 74))
    d.rectangle([74, 146, 82, 155], fill=(36, 30, 34))
    d.line([(78, 146), (86, 133)], fill=(226, 218, 200))
    for x, y in ((12, 156), (196, 156), (204, 161)):
        d.rectangle([x, y, x + 24, y + 6], fill=(222, 198, 146), outline=(60, 36, 20))
        d.ellipse([x + 21, y, x + 27, y + 6], fill=(184, 152, 104), outline=(60, 36, 20))
    # pénombre sur les bords
    shade = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for i in range(18):
        sd.rectangle([i, i, w - 1 - i, h - 1 - i], outline=(10, 4, 2, max(0, 110 - i * 7)))
    return Image.alpha_composite(img, shade)


def square(master, size, scale, background=None):
    canvas = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    ratio = size * scale / max(master.size)
    resample = Image.NEAREST if ratio >= 1 else Image.LANCZOS
    art = master.resize((max(1, round(master.width * ratio)), max(1, round(master.height * ratio))), resample)
    canvas.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return canvas


def medallion(face):
    """Visage dans un disque ambré cerclé d'or, à la résolution native du portrait."""
    size = face.width
    disc = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse([0, 0, size - 1, size - 1], fill=(138, 90, 48, 255))
    disc.alpha_composite(face)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    result = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    result.paste(disc, (0, 0), mask)
    d = ImageDraw.Draw(result)
    d.ellipse([0, 0, size - 1, size - 1], outline=(33, 19, 12, 255))
    d.ellipse([1, 1, size - 2, size - 2], outline=(232, 178, 82, 255), width=2)
    return result


HAND = (
    "....oo........",
    "...oLLo.......",
    "...oLMo.ooo...",
    "..oLMMooLLLo..",
    "..oLMoLLLMMSo.",
    ".oLMMoooooooo.",
    ".oLMMoLLLMMSo.",
    ".oLMMooooooo..",
    ".oLMMoLLMMSo..",
    ".oLMMMooooo...",
    "..oMMMoLMSo...",
    "..oSMMMoooo...",
    "...oSSSSo.....",
    "....oooo......",
)


def with_wand(master):
    """Sa main gauche (il était gaucher) levée avec une baguette, dessinée sur le portrait fourni."""
    img = master.copy()
    d = ImageDraw.Draw(img)
    ink = (15, 14, 28, 255)
    # manche et revers
    d.polygon([(77, 91), (80, 83), (83, 78), (93, 79), (96, 83), (99, 91)], fill=(68, 82, 65, 255), outline=ink)
    d.polygon([(80, 90), (82, 84), (85, 81), (84, 91)], fill=(46, 59, 48, 255))
    d.line([(91, 83), (94, 87), (95, 90)], fill=(93, 107, 88, 255), width=2)
    d.polygon([(82, 79), (84, 76), (93, 77), (95, 81)], fill=(86, 44, 36, 255), outline=ink)
    d.line([(84, 79), (93, 80)], fill=(232, 178, 82, 255))
    # baguette : contour, bois, reflet, bague d'or
    butt, tip = (87, 74), (103, 37)
    d.line([butt, tip], fill=ink, width=4)
    d.line([butt, tip], fill=(132, 86, 46, 255), width=2)
    d.line([(90, 66), (102, 39)], fill=(190, 138, 78, 255))
    d.rectangle([92, 59, 94, 60], fill=(232, 178, 82, 255))
    # poing refermé sur la baguette
    colors = {"o": ink, "L": (232, 182, 146, 255), "M": (206, 148, 114, 255), "S": (156, 102, 80, 255)}
    for row, line in enumerate(HAND):
        for col, key in enumerate(line):
            if key in colors:
                img.putpixel((80 + col, 65 + row), colors[key])
    # étincelle
    gold, white = (255, 198, 80, 255), (255, 246, 200, 255)
    cx, cy = tip
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        for step, color in ((1, white), (2, white), (3, gold), (4, gold), (5, gold)):
            img.putpixel((cx + dx * step, cy + dy * step), color)
    for dx, dy in ((0, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        img.putpixel((cx + dx, cy + dy), white)
    for x, y, color in ((96, 29, gold), (106, 27, white), (97, 44, white), (106, 46, gold), (101, 22, gold)):
        img.putpixel((x, y), color)
    return img


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--portrait", type=Path, help="Une autre image de Léonard")
    args = parser.parse_args()
    WEB.mkdir(parents=True, exist_ok=True)
    master = Image.open(args.portrait or PORTRAIT).convert("RGBA")
    emblem = master if args.portrait else medallion(master.crop(FACE_BOX))
    (master if args.portrait else with_wand(master)).save(WEB / "leonardo.png")
    room().save(WEB / "atelier.png")

    wood = (43, 26, 16, 255)
    square(emblem, 512, 0.9, wood).save(WEB / "icon.png")
    for density, launcher, foreground in (("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216), ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432)):
        folder = RES / f"mipmap-{density}"
        square(emblem, launcher, 0.92, wood).save(folder / "ic_launcher.png")
        square(emblem, launcher, 0.82, wood).save(folder / "ic_launcher_round.png")
        square(emblem, foreground, 0.62).save(folder / "ic_launcher_foreground.png")
    for splash in RES.glob("drawable*/splash.png"):
        with Image.open(splash) as old:
            size = old.size
        canvas = Image.new("RGBA", size, (27, 16, 10, 255))
        art = square(emblem, round(min(size) * 0.55), 1)
        canvas.alpha_composite(art, ((size[0] - art.width) // 2, (size[1] - art.height) // 2))
        canvas.convert("RGB").save(splash)


if __name__ == "__main__":
    main()
