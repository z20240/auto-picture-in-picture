# 產生 Chrome Web Store 用的 1280x800 宣傳截圖 -> dist/store/screenshot-1280x800.png
# 需求：Pillow。執行：python3 scripts/make-screenshot.py
from PIL import Image, ImageDraw, ImageFont
import os
W, H = 1280, 800
PINK = (228, 0, 127); DARK = (28, 28, 34)
img = Image.new("RGB", (W, H), (255, 255, 255)); d = ImageDraw.Draw(img, "RGBA")
for y in range(H):
    tp = y / H
    d.line([(0, y), (W, y)], fill=(int(255+(251-255)*tp), int(255+(233-255)*tp), int(255+(243-255)*tp)))
def font(sz, bold=False):
    for p in (["/System/Library/Fonts/Supplemental/Arial Bold.ttf"] if bold else ["/System/Library/Fonts/Supplemental/Arial.ttf"]) + ["/System/Library/Fonts/Helvetica.ttc"]:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()
def ctext(y, t, f, fill):
    d.text(((W - d.textlength(t, font=f)) / 2, y), t, font=f, fill=fill)
ctext(96, "Auto Picture in Picture", font(58, True), DARK)
ctext(180, "Switch tabs — your video keeps playing in a floating window.", font(28), (90, 90, 96))
def tri(cx, cy, s, fill):
    d.polygon([(cx-s*0.32, cy-s*0.5), (cx-s*0.32, cy+s*0.5), (cx+s*0.5, cy)], fill=fill)
bx0, by0, bx1, by1 = 210, 290, 900, 730
d.rounded_rectangle([bx0+8, by0+14, bx1+8, by1+14], 18, fill=(0,0,0,40))
d.rounded_rectangle([bx0, by0, bx1, by1], 18, fill=(255,255,255))
d.rounded_rectangle([bx0, by0, bx1, by0+46], 18, fill=(236,236,238))
d.rectangle([bx0, by0+30, bx1, by0+46], fill=(236,236,238))
for i, c in enumerate([(255,95,86),(255,189,46),(39,201,63)]):
    d.ellipse([bx0+20+i*22, by0+16, bx0+34+i*22, by0+30], fill=c)
d.rounded_rectangle([bx0+18, by0+62, bx1-18, by1-18], 10, fill=DARK)
tri((bx0+bx1)//2, (by0+62+by1-18)//2, 90, (255,255,255,70))
px0, py0, px1, py1 = 812, 556, 1092, 712
d.rounded_rectangle([px0+6, py0+10, px1+6, py1+10], 16, fill=(0,0,0,70))
d.rounded_rectangle([px0, py0, px1, py1], 16, fill=DARK, outline=PINK, width=3)
tri((px0+px1)//2, (py0+py1)//2, 60, PINK)
d.text((px0+16, py0+12), "PiP", font=font(20, True), fill=(255,255,255,220))
os.makedirs("dist/store", exist_ok=True)
img.save("dist/store/screenshot-1280x800.png")
print("saved dist/store/screenshot-1280x800.png")
