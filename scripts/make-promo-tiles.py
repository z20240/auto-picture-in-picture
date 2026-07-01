# 產生 Chrome Web Store 宣傳圖塊：440x280 與 1400x560（RGB, 無 alpha）
from PIL import Image, ImageDraw, ImageFont
import os
PINK = (228, 0, 127); DARK = (28, 28, 34); GRAY = (90, 90, 96)

def font(sz, bold=False):
    for p in (["/System/Library/Fonts/Supplemental/Arial Bold.ttf"] if bold else ["/System/Library/Fonts/Supplemental/Arial.ttf"]) + ["/System/Library/Fonts/Helvetica.ttc"]:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()

def bg(d, W, H):
    for y in range(H):
        tp = y / H
        d.line([(0, y), (W, y)], fill=(int(255+(251-255)*tp), int(255+(233-255)*tp), int(255+(243-255)*tp)))

def tri(d, cx, cy, s, fill):
    d.polygon([(cx-s*0.32, cy-s*0.5), (cx-s*0.32, cy+s*0.5), (cx+s*0.5, cy)], fill=fill)

def icon_card(d, x, y, size):
    r = size*0.24
    d.rounded_rectangle([x, y, x+size, y+size], radius=r, fill=PINK)
    tri(d, x+size*0.52, y+size*0.5, size*0.5, (255,255,255))

def wrap(d, text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur+" "+w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def browser_mock(d, bx0, by0, bx1, by1):
    d.rounded_rectangle([bx0+6, by0+10, bx1+6, by1+10], 14, fill=(0,0,0,40))
    d.rounded_rectangle([bx0, by0, bx1, by1], 14, fill=(255,255,255))
    d.rounded_rectangle([bx0, by0, bx1, by0+34], 14, fill=(236,236,238))
    d.rectangle([bx0, by0+22, bx1, by0+34], fill=(236,236,238))
    for i, c in enumerate([(255,95,86),(255,189,46),(39,201,63)]):
        d.ellipse([bx0+14+i*16, by0+11, bx0+24+i*16, by0+21], fill=c)
    d.rounded_rectangle([bx0+12, by0+44, bx1-12, by1-12], 8, fill=DARK)
    tri(d, (bx0+bx1)//2, (by0+44+by1-12)//2, 54, (255,255,255,70))

# ---------- 440x280 ----------
W, H = 440, 280
img = Image.new("RGB", (W, H), (255,255,255)); d = ImageDraw.Draw(img, "RGBA")
bg(d, W, H)
icon_card(d, 36, 92, 96)
tf = font(30, True)
lines = wrap(d, "Auto Picture in Picture", tf, W-170)
ty = 84 if len(lines) > 1 else 100
for ln in lines:
    d.text((160, ty), ln, font=tf, fill=DARK); ty += 36
d.text((160, ty+6), "Floating video, zero clicks", font=font(16), fill=GRAY)
os.makedirs("dist/store", exist_ok=True)
img.save("dist/store/promo-small-440x280.png")

# ---------- 1400x560 ----------
W, H = 1400, 560
img = Image.new("RGB", (W, H), (255,255,255)); d = ImageDraw.Draw(img, "RGBA")
bg(d, W, H)
icon_card(d, 90, 96, 88)
tf = font(66, True)
tx = 90
ty = 210
for ln in wrap(d, "Auto Picture in Picture", tf, 640):
    d.text((tx, ty), ln, font=tf, fill=DARK); ty += 78
d.text((tx, ty+14), "Switch tabs — your video keeps floating.", font=font(30), fill=GRAY)
d.text((tx, ty+58), "No clicks. No shortcuts. Ever.", font=font(30, True), fill=PINK)
# right: browser + PiP
browser_mock(d, 820, 150, 1230, 430)
px0, py0, px1, py1 = 1150, 330, 1330, 450
d.rounded_rectangle([px0+5, py0+8, px1+5, py1+8], 14, fill=(0,0,0,70))
d.rounded_rectangle([px0, py0, px1, py1], 14, fill=DARK, outline=PINK, width=3)
tri(d, (px0+px1)//2, (py0+py1)//2, 46, PINK)
d.text((px0+12, py0+8), "PiP", font=font(16, True), fill=(255,255,255,220))
img.save("dist/store/promo-marquee-1400x560.png")
print("saved promo tiles")
