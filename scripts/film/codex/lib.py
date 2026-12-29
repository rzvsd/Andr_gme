import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
def load(c):
    v=cv2.VideoCapture(f'/tmp/c{c}.mp4'); F=[]
    while True:
        ok,f=v.read()
        if not ok: return F
        F.append(f)
def font(sz,w):
    f=ImageFont.truetype('/tmp/w/mont.ttf',sz); f.set_variation_by_axes([w]); return f
