import { COLORS } from "../theme/tokens.js";

// The clear colour under every scene is the arena black (DESIGN-DIRECTION.md 2.1).
export const CANVAS_BACKGROUND_COLOR = COLORS.bg;

export const FIXED_UPS = 60;
// Result ignores input this long after it opens: a finger still hammering SHOOT when the match ends must not press
// REMATCH or SHARE. An input guard, not motion (so not a MOTION token).
export const RESULT_INPUT_GUARD_SECONDS = 0.8;
export const GRAVITY = 1600;

export const PLAYER_MAX_SPEED = 360;
export const PLAYER_ACCELERATION = 2400;
export const PLAYER_FRICTION = 2200;
export const PLAYER_JUMP_SPEED = 560;
export const PLAYER_BULLET_DAMAGE = 25;
export const PLAYER_COLOR = "#4fc3f7";
export const PLAYER_FACING_MARKER_COLOR = "#0c2b3a";
export const PLAYER2_COLOR = "#81a84d";
export const PLAYER2_FACING_MARKER_COLOR = "#3a2b12";

export const ENEMY_COLOR_BY_TYPE = Object.freeze({
  GRUNT: "#cf5f5f",
  SNIPER: "#7b9bcf",
  RUSHER: "#d18f4f",
  TANK: "#6d8a5d",
  BOSS: "#8f58b5",
});

export const CAMERA_LERP = 0.12;

export const DEFAULT_SOUND_ENABLED = true;
export const DEFAULT_MUSIC_ENABLED = true;
