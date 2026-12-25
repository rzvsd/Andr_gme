# python strip.py <framesdir> <label> <out.png> [cols] [width]   -> contact sheet of <label>-*.png, each frame marked with its time in ms
import sys, glob, os
from PIL import Image, ImageDraw
d, label, out = sys.argv[1:4]
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
w = int(sys.argv[5]) if len(sys.argv) > 5 else 500
files = sorted(glob.glob(os.path.join(d, label + '-*.png')))
ims = [Image.open(f).convert('RGB') for f in files]
ims = [i.resize((w, int(i.height * w / i.width))) for i in ims]
h = ims[0].height
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
for k, (f, im) in enumerate(zip(files, ims)):
    ImageDraw.Draw(im).rectangle((0, 0, 86, 16), fill=(0, 0, 0))
    ImageDraw.Draw(im).text((4, 2), os.path.basename(f).rsplit('-', 1)[1][:-4].lstrip('0').rjust(1, '0') + ' ms', fill=(255, 255, 0))
    sheet.paste(im, ((k % cols) * w, (k // cols) * h))
sheet.save(out)
print(out, len(ims), 'frames')
