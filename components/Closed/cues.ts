import { play, type SoundName } from "cuelume";

const key = "closed.cues.v1";
let enabled = true;

export function readCues() {
  try {
    enabled = localStorage.getItem(key) !== "off";
  } catch {
    /* Keep this tab's setting. */
  }
  return enabled;
}

export function setCues(value: boolean) {
  enabled = value;
  try {
    localStorage.setItem(key, value ? "on" : "off");
  } catch {
    /* Keep this tab's setting. */
  }
  if (value) cue("toggle");
}

// Use the shared engine's master mute and volume, with a warmer material
// just for Closed. Never trigger cues from hover, autoplay or slider movement.
export function cue(sound: SoundName, back = false) {
  if (!enabled) return;
  play(sound, {
    theme: "default",
    direction: back ? "back" : "forward",
    emphasis: "subtle",
    volume: sound === "tap" ? 0.4 : 0.65,
  });
}
