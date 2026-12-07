"""Builds story-sheet.jpg for the home page cards from drawings: no real photo and nobody's face.
Replace with real, face-blurred photos of this school once it has permission and a library.
Run: python tools/story_art.py"""
import os, random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, CELL, CELLS = 384, 512, 256, 8  # a card is 3:4 on screen, stored squeezed into a square cell
SKIES = [('#7ec8f2', '#dff3ff'), ('#f9a45c', '#ffe3b0'), ('#8e7cf0', '#e4ddff'), ('#35b8a8', '#d4f6ef'),
         ('#f2718b', '#ffd9e0'), ('#3f6fd6', '#bcd3ff')]
SHIRTS = ['#ffffff', '#f7c600', '#2f4b8f', '#2e8b57', '#d94b4b', '#7a4fc2', '#e8763a', '#c9b28a']
HAIR, SKIN = '#2b2530', '#e8b48c'


def gradient(top, bottom):
    one = Image.new('RGB', (1, 2))
    one.putpixel((0, 0), tuple(int(top[i:i + 2], 16) for i in (1, 3, 5)))
    one.putpixel((0, 1), tuple(int(bottom[i:i + 2], 16) for i in (1, 3, 5)))
    return one.resize((W, H), Image.BILINEAR)


def person(d, x, y, s, shirt, back=False):
    d.rounded_rectangle([x - s, y, x + s, y + s * 2.4], radius=s * 0.8, fill=shirt)
    d.ellipse([x - s * 0.62, y - s * 1.2, x + s * 0.62, y + s * 0.05], fill=HAIR if back else SKIN)
    if not back:
        d.pieslice([x - s * 0.66, y - s * 1.28, x + s * 0.66, y - s * 0.2], 180, 360, fill=HAIR)


def crowd(d, top, rows, per, size, shirts, back=False):
    for r in range(rows):
        s = size * (1 + r * 0.14)
        for i in range(per):
            x = (i + 0.5 + (r % 2) * 0.35) * W / per + random.uniform(-4, 4)
            person(d, x, top + r * s * 2, s, random.choice(shirts), back)


def bunting(d, y):
    for i in range(14):
        x = i * W / 13
        d.polygon([(x - 13, y), (x + 13, y), (x, y + 30)], fill=random.choice(SHIRTS[1:]))


def group(d):
    d.rectangle([40, 150, W - 40, 300], fill='#f1e7d0')
    d.polygon([(25, 155), (W / 2, 70), (W - 25, 155)], fill='#b9533f')
    for x in range(70, W - 80, 55):
        d.rectangle([x, 185, x + 32, 240], fill='#5d7fa8')
    d.rectangle([0, 300, W, H], fill='#58a05a')
    crowd(d, 300, 3, 8, 19, ['#ffffff', random.choice(SHIRTS[1:])])


def stage(d):
    d.rectangle([0, 0, W, 300], fill='#f6ecd9')
    bunting(d, 24)
    d.rounded_rectangle([50, 90, W - 50, 190], radius=14, fill=random.choice(['#2f4b8f', '#7a4fc2', '#2e8b57']))
    for y, w in ((122, 190), (152, 130)):
        d.rounded_rectangle([W / 2 - w / 2, y, W / 2 + w / 2, y + 14], radius=7, fill='#ffe27a')
    d.rectangle([0, 270, W, 300], fill='#c0392b')
    for i in range(3):
        person(d, 120 + i * 72, 218, 17, random.choice(SHIRTS))
    d.rectangle([0, 300, W, H], fill='#5b6472')
    crowd(d, 325, 4, 7, 21, SHIRTS, back=True)


def field(d):
    d.ellipse([-80, 190, W + 80, 330], fill='#3f8f52')
    d.rectangle([0, 260, W, H], fill='#4aa35d')
    for y in (330, 420):
        d.line([(0, y + 40), (W, y)], fill='#e9f5e9', width=5)
    for i in range(6):
        x = 34 + i * 63
        d.line([(x, 130), (x, 300)], fill='#6b5a48', width=5)
        d.polygon([(x, 132), (x + 48, 150), (x, 178)], fill=random.choice(SHIRTS[1:]))
    crowd(d, 320, 2, 6, 24, [random.choice(SHIRTS[1:])])


def classroom(d):
    d.rectangle([0, 0, W, H], fill='#f3e6c8')
    d.rounded_rectangle([40, 70, W - 40, 220], radius=8, fill='#2f6b4f', outline='#8a6a45', width=9)
    for y in (110, 140, 170):
        d.line([(80, y), (random.randint(170, 300), y)], fill='#dfeee6', width=6)
    person(d, 300, 215, 20, '#ffffff')
    for row in range(3):
        y = 300 + row * 75
        for i in range(4):
            x = 52 + i * 94
            person(d, x, y, 22, '#ffffff', back=True)
            d.rectangle([x - 38, y + 34, x + 38, y + 50], fill='#9c7248')


def party(d):
    for _ in range(14):
        x, y = random.randint(20, W - 20), random.randint(30, 250)
        d.line([(x, y + 28), (x + random.randint(-14, 14), y + 90)], fill='#ffffff', width=2)
        d.ellipse([x - 22, y - 28, x + 22, y + 28], fill=random.choice(SHIRTS[1:]))
    d.rectangle([0, 330, W, H], fill='#8b8f99')
    crowd(d, 320, 3, 6, 25, SHIRTS)


random.seed(7)  # the same sheet every build
sheet = Image.new('RGB', (CELL * CELLS, CELL * CELLS), (28, 28, 32))
scenes = [group, stage, field, classroom, party]
for i in range(48):
    card = gradient(*SKIES[(i * 5 + i // 6) % len(SKIES)])
    scenes[(i + i // CELLS) % len(scenes)](ImageDraw.Draw(card))
    sheet.paste(card.resize((CELL, CELL), Image.LANCZOS), ((i % CELLS) * CELL, (i // CELLS) * CELL))
out = os.path.join(ROOT, 'story-sheet.jpg')
sheet.save(out, quality=84, optimize=True, progressive=True)
print(out, os.path.getsize(out), 'bytes')
