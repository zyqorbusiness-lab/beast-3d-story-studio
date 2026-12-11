#!/usr/bin/env python3
"""Build the caption plates overlaid at encode time.

Every plate that could be mistaken for original footage carries the recreation label, so the label is
never off screen while a date, a place or a source credit is on screen.
"""
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def plate():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def centred(d, y, text, font, fill=(255, 255, 255, 255), shadow=True):
    w = d.textlength(text, font=font)
    x = (W - w) / 2
    if shadow:
        d.text((x + 3, y + 3), text, font=font, fill=(0, 0, 0, 140))
    d.text((x, y), text, font=font, fill=fill)


# 1. opening label, on screen from 0.6 s before anything else is said about the incident
im = plate(); d = ImageDraw.Draw(im)
centred(d, 300, "3D RECREATION", ImageFont.truetype(BOLD, 78))
centred(d, 400, "Rendered scene, not original footage", ImageFont.truetype(REG, 42), (255, 255, 255, 235))
im.save("out/cap0.png")

# 2. place and date, with the recreation label on the same plate so the two cannot be separated
im = plate(); d = ImageDraw.Draw(im)
centred(d, 230, "AJMAN BEACH, UAE", ImageFont.truetype(BOLD, 82))
centred(d, 330, "25 NOVEMBER 2026", ImageFont.truetype(BOLD, 46), (255, 255, 255, 240))
box = (250, 420, 830, 500)
d.rectangle(box, fill=(0, 0, 0, 150))
centred(d, 442, "3D RECREATION OF THE REPORTED SCENE", ImageFont.truetype(BOLD, 30))
im.save("out/cap1.png")

# 3. end card: reporting credit plus the same label above it
im = plate(); d = ImageDraw.Draw(im)
centred(d, 1660, "3D recreation of the reported scene", ImageFont.truetype(REG, 38), (255, 255, 255, 235))
centred(d, 1730, "Source: India Today, 4 December 2026", ImageFont.truetype(BOLD, 40))
im.save("out/cap3.png")

# 4. the explanation card keeps its own text, and gets the label underneath
im = plate(); d = ImageDraw.Draw(im)
centred(d, 330, "SUPERIOR MIRAGE", ImageFont.truetype(BOLD, 78))
centred(d, 440, "A 3D recreation, not footage", ImageFont.truetype(REG, 38), (255, 255, 255, 235))
im.save("out/cap2.png")
print("plates written: cap0 cap1 cap2 cap3")
