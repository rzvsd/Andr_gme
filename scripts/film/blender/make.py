"""python make.py out w h samples t0 t1 fps: the pictures of the film from t0 to t1.
Pictures of the shard's night are kept as .exr in out/memory first (needed from 43.3 on); from 49 they are the film."""
import os
import sys
import time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from story import *
from kit import develop


def grab(path):
    """Renders to an .exr and gives back its numbers."""
    s = bpy.context.scene
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    px = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    return px.reshape(h, w, 4)[::-1, :, :3].copy()


def save(a, path):
    from PIL import Image
    Image.fromarray((develop(a) * 255 + 0.5).astype(np.uint8)).save(path, quality=95)


if __name__ == "__main__":
    out, w, h, spp, t0, t1, fps = sys.argv[1], *map(int, sys.argv[2:5]), float(sys.argv[5]), float(sys.argv[6]), float(sys.argv[7])
    os.makedirs(out + "/memory", exist_ok=True)
    S = Story(w, h, spp)
    todo = [i for i in range(round(t0 * fps), round(t1 * fps)) if not os.path.exists(f"{out}/{i:05d}.jpg")]
    s = time.time()
    for i in todo:  # the night in the shard
        t = i / fps
        if t < 43.3 or t >= END:
            continue
        exr = f"{out}/memory/{i:05d}.exr"
        if not os.path.exists(exr) or t >= IN:
            S.pose_memory(t)
            a = grab(exr)
            if t >= IN:
                save(a, f"{out}/{i:05d}.jpg")
    for i in todo:
        t = i / fps
        if t >= IN:
            continue
        S.pose(t)
        if t >= 43.3:
            S.shard.picture(os.path.abspath(f"{out}/memory/{i:05d}.exr"))
        tmp = f"{out}/{i:05d}.exr"
        a = grab(tmp)
        os.remove(tmp)
        save(a, f"{out}/{i:05d}.jpg")
    print("DONE", len(todo), "pictures", round((time.time() - s) / max(1, len(todo)), 2), "s each", flush=True)
