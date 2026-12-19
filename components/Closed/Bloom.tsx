import type { CSSProperties } from "react";
import { sounds, type Sound } from "./library";
import css from "./room.module.css";

export default function Bloom({ sound }: { sound: Sound }) {
  const palette = sounds[sound][1];
  return (
    <span
      aria-hidden="true"
      className={css.bloom}
      style={
        {
          "--night": palette.dark,
          "--day": palette.light,
        } as CSSProperties
      }
    />
  );
}
