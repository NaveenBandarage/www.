import { useEffect, useState, type ReactNode } from "react";
import { MotionContext, type MotionStyle } from "./motion";
import css from "./today.module.css";

const preference = "closed.motion.v1";

export default function MotionRoot({ children }: { children: ReactNode }) {
  const [style, setStyle] = useState<MotionStyle>();
  useEffect(() => {
    let current: MotionStyle = "original";
    try {
      if (localStorage.getItem(preference) === "glide") current = "glide";
    } catch {
      /* Keep the default when storage is unavailable. */
    }
    setStyle(current);
  }, []);

  function changeStyle(choice: MotionStyle) {
    setStyle(choice);
    try {
      localStorage.setItem(preference, choice);
    } catch {
      /* Session only. */
    }
  }

  if (!style) return <div className={css.pending} />;
  return (
    <MotionContext.Provider value={{ style, changeStyle }}>
      {children}
    </MotionContext.Provider>
  );
}
