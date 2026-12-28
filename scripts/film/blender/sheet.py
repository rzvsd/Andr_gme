"""python sheet.py pictures_dir columns fps out.jpg [from to [every]] : the pictures on one sheet, each with its second."""
import glob
import sys
from PIL import Image, ImageDraw
d, cols, fps, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
a, b = (float(sys.argv[5]), float(sys.argv[6])) if len(sys.argv) > 6 else (0, 1e9)
every = int(sys.argv[7]) if len(sys.argv) > 7 else 1
fs = [f for f in sorted(glob.glob(d + "/*.jpg")) if a <= int(f[-9:-4]) / fps <= b][::every]
w = 1920 // cols
h = round(w * 592 / 1280)
W = Image.new("RGB", (cols * w, -(-len(fs) // cols) * h))
for i, f in enumerate(fs):
    x = Image.open(f).resize((w, h))
    ImageDraw.Draw(x).text((6, 4), f"{int(f[-9:-4]) / fps:.2f}", fill=(255, 255, 0))
    W.paste(x, (i % cols * w, i // cols * h))
W.save(out, quality=88)
