from edit import *
GREEN=(191,240,140)
import sys
F=load(3)
shot(F,204,336,216,None,kill=[(560,60,900,340)],) if False else None
import copy
# ch3: the stray 01 02 03 tags; the caption stays: only the tag spots change
shot(F,204,336,216,None,kill=[(600,110,700,160),(715,165,810,225),(790,210,890,275)])
save(3,F)
F=load(6)
shot(F,0,120,12,None,caption('DOT','We win more light. Why do the flowers still fade?',GREEN),(21,105))
shot(F,120,252,132,None,caption('MOCHI','Look who glows brighter every time.',GREEN),(141,237))
save(6,F)
