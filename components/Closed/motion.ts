import { createContext, useContext } from "react";
import useReducedMotion from "../../lib/useReducedMotion";

export type MotionStyle = "original" | "glide";
export const glideEase = [0.22, 0.9, 0.26, 1] as const;

interface MotionSettings {
  style: MotionStyle;
  changeStyle: (style: MotionStyle) => void;
}

export const MotionContext = createContext<MotionSettings>(null);

export function useMotionStyle() {
  const settings = useContext(MotionContext);
  const reduced = useReducedMotion();
  return {
    ...settings,
    reduced,
    glide: !reduced && settings.style === "glide",
  };
}
