#!/usr/bin/env python3
"""Images pixel art provisoires du jeu (décor, portrait, icônes Android).

Usage : python3 scripts/leonardo/generate-art.py [--portrait mon_image.png]
Sans option, un portrait original est dessiné. Avec --portrait, votre image (PNG à fond
transparent de préférence) devient le portrait, l'icône et l'écran de démarrage.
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

OUT = (33, 19, 12, 255)


def outline(img):
    """Contour sombre d'un pixel autour de la silhouette."""
    alpha = img.getchannel("A").load()
    w, h = img.size
    result = img.copy()
    px = result.load()
    for y in range(h):
        for x in range(w):
            if alpha[x, y]:
                continue
            if any(0 <= x + dx < w and 0 <= y + dy < h and alpha[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = OUT
    return result


def portrait():
    img = Image.new("RGBA", (96, 112), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    robe, robe_dark, robe_light = (96, 40, 33), (68, 27, 24), (132, 62, 42)
    hair, hair_mid, hair_dark = (226, 220, 205), (190, 182, 166), (143, 134, 122)
    skin, skin_light, skin_dark = (214, 160, 118), (236, 188, 140), (170, 112, 82)
    cap, cap_dark, cap_light = (88, 53, 36), (60, 35, 25), (124, 80, 48)

    # robe et épaules
    d.polygon([(3, 111), (7, 90), (17, 76), (32, 68), (64, 68), (79, 76), (89, 90), (93, 111)], fill=robe)
    d.polygon([(3, 111), (7, 90), (17, 76), (28, 71), (22, 90), (21, 111)], fill=robe_dark)
    d.polygon([(70, 72), (79, 76), (89, 90), (93, 111), (82, 111), (79, 90)], fill=robe_light)
    for x0, x1 in ((28, 25), (68, 72)):
        d.line([(x0, 86), (x1, 111)], fill=robe_dark, width=2)

    # chevelure longue
    d.polygon([(27, 26), (35, 17), (62, 17), (70, 27), (74, 45), (72, 58), (79, 72), (73, 80), (66, 74), (30, 74), (22, 81), (17, 71), (24, 58), (22, 44)], fill=hair_mid)
    for pts in ([(27, 34), (24, 48), (27, 58), (21, 70), (22, 76)], [(31, 40), (29, 52), (32, 62), (27, 72)]):
        d.line(pts, fill=hair_dark, width=2)
    for pts in ([(69, 33), (72, 47), (68, 58), (75, 70), (73, 76)], [(66, 42), (67, 54), (64, 62), (69, 71)]):
        d.line(pts, fill=hair, width=2)

    # visage
    d.polygon([(34, 28), (39, 22), (57, 22), (62, 28), (63, 48), (57, 58), (39, 58), (33, 48)], fill=skin)
    d.polygon([(34, 28), (38, 25), (37, 46), (40, 57), (33, 48)], fill=skin_dark)
    d.polygon([(55, 33), (61, 36), (61, 48), (57, 52), (55, 45)], fill=skin_light)
    d.line([(40, 29), (56, 29)], fill=skin_dark)
    d.line([(43, 26), (53, 26)], fill=skin_dark)

    # sourcils et regard
    d.line([(37, 36), (40, 34), (45, 35)], fill=hair, width=2)
    d.line([(51, 35), (56, 34), (59, 36)], fill=hair, width=2)
    for x in (39, 52):
        d.rectangle([x, 38, x + 5, 40], fill=(240, 226, 204))
        d.rectangle([x + 2, 38, x + 4, 40], fill=(78, 70, 52))
        d.point((x + 3, 38), fill=(255, 250, 235))
        d.line([(x - 1, 37), (x + 5, 37)], fill=(92, 56, 42))
        d.line([(x, 42), (x + 4, 42)], fill=skin_dark)

    # nez
    d.polygon([(47, 37), (50, 37), (52, 49), (45, 49)], fill=skin_light)
    d.line([(47, 38), (45, 47), (44, 49), (47, 50), (51, 49)], fill=skin_dark)

    # barbe et moustache
    d.polygon([(34, 46), (40, 51), (56, 51), (62, 45), (66, 58), (63, 70), (66, 77), (57, 80), (59, 89), (50, 87), (48, 96), (43, 88), (35, 90), (37, 80), (29, 77), (32, 67), (30, 58)], fill=hair)
    for pts in ([(37, 58), (34, 68), (37, 76)], [(43, 62), (41, 76), (44, 85)], [(40, 80), (38, 87)]):
        d.line(pts, fill=hair_dark)
    for pts in ([(48, 63), (49, 75), (47, 93)], [(55, 60), (58, 70), (55, 79), (57, 86)], [(60, 56), (63, 66), (60, 74)]):
        d.line(pts, fill=hair_mid)
    d.polygon([(48, 50), (40, 52), (35, 59), (42, 57), (48, 55), (54, 57), (61, 58), (56, 52)], fill=(244, 239, 226))
    d.line([(37, 59), (43, 56), (48, 54), (53, 56), (59, 59)], fill=hair_dark)
    d.line([(44, 58), (52, 58)], fill=(150, 78, 66), width=1)

    # bonnet souple
    d.polygon([(25, 25), (28, 14), (39, 6), (57, 5), (71, 11), (76, 21), (69, 27), (62, 23), (34, 23), (29, 29)], fill=cap)
    d.polygon([(25, 25), (28, 14), (39, 6), (36, 14), (32, 22), (29, 29)], fill=cap_dark)
    d.line([(44, 8), (57, 7), (69, 12), (73, 19)], fill=cap_light, width=2)
    d.line([(33, 23), (63, 23)], fill=cap_dark, width=3)
    d.polygon([(66, 12), (80, 3), (77, 9), (70, 15)], fill=(205, 177, 112))

    # main tenant une plume
    d.line([(76, 100), (88, 74)], fill=(236, 230, 214), width=2)
    d.polygon([(85, 80), (93, 66), (86, 70)], fill=(236, 230, 214))
    d.polygon([(66, 97), (73, 94), (80, 97), (80, 103), (73, 106), (66, 103)], fill=skin)
    for y in (98, 101):
        d.line([(72, y), (79, y)], fill=skin_dark)
    d.polygon([(55, 99), (66, 95), (66, 105), (56, 111), (50, 111)], fill=robe_light)
    return outline(img)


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


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--portrait", type=Path, help="Votre image de Léonard")
    args = parser.parse_args()
    WEB.mkdir(parents=True, exist_ok=True)
    master = Image.open(args.portrait).convert("RGBA") if args.portrait else portrait()
    master.save(WEB / "leonardo.png")
    room().save(WEB / "atelier.png")

    wood = (43, 26, 16, 255)
    square(master, 512, 0.9, wood).save(WEB / "icon.png")
    for density, launcher, foreground in (("mdpi", 48, 108), ("hdpi", 72, 162), ("xhdpi", 96, 216), ("xxhdpi", 144, 324), ("xxxhdpi", 192, 432)):
        folder = RES / f"mipmap-{density}"
        square(master, launcher, 0.92, wood).save(folder / "ic_launcher.png")
        square(master, launcher, 0.82, wood).save(folder / "ic_launcher_round.png")
        square(master, foreground, 0.62).save(folder / "ic_launcher_foreground.png")
    for splash in RES.glob("drawable*/splash.png"):
        with Image.open(splash) as old:
            size = old.size
        canvas = Image.new("RGBA", size, (27, 16, 10, 255))
        art = square(master, round(min(size) * 0.55), 1)
        canvas.alpha_composite(art, ((size[0] - art.width) // 2, (size[1] - art.height) // 2))
        canvas.convert("RGB").save(splash)


if __name__ == "__main__":
    main()
