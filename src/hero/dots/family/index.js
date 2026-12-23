import dot from "./dot.js";
import clunk from "./clunk.js";
import zip from "./zip.js";
import hoop from "./hoop.js";
import nova from "./nova.js";
import nap from "./nap.js";
import ray from "./ray.js";
import gulp from "./gulp.js";

// The Dot family: eight small worlds from one sky. Dot is the main hero. Each one has an outline of its own, so it is
// known in the dark by its shape alone. All eight have the same hit box, speed and jump.
export const FAMILY = [dot, clunk, zip, hoop, nova, nap, ray, gulp];
export const getMember = (id) => FAMILY.find((d) => d.id === id) ?? null;
