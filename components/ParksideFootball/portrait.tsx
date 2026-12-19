import { useRef, useEffect } from "react";
import { athlete } from "./athlete";
import styles from "./game.module.css";

// Use the on-field model for the roster buttons, with the camera at eye level.
export default function Portrait({ index }: { index: number }) {
  const portrait = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = portrait.current.getContext("2d");
    ctx.clearRect(0, 0, 96, 96);
    ctx.save();
    ctx.setTransform(5.15, 0, 0, 5.15, 48, 139);
    athlete(
      ctx,
      { x: 0, y: 0, vx: 0, vy: 0, step: 0, heading: Math.PI },
      index,
      true,
      0,
      false,
      false,
      0,
      0,
    );
    ctx.restore();
  }, [index]);
  return (
    <canvas
      className={styles.portrait}
      width="96"
      height="96"
      ref={portrait}
      aria-hidden="true"
    />
  );
}
