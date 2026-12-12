import { m, type MotionValue, type MotionStyle } from "framer-motion";
import type { CSSProperties, RefObject } from "react";
import styles from "./footer.module.css";

// The bottoms of the letters continue past the viewBox, like ink running
// off the edge of the panel. Keep each outline separate for the stagger.
const e =
  "M0 157C0 99 39 57 96 57C157 57 191 100 191 158V172H52C57 195 72 207 98 207C117 207 129 199 136 188H189C177 227 145 251 97 251C39 251 0 215 0 157ZM53 136H139C135 114 119 100 96 100C74 100 58 113 53 136Z";
const letters = [
  { x: 0, d: "M0 246V-28H53L150 139V-28H207V246H154L57 79V246Z" },
  {
    x: 225,
    d: "M0 154C0 98 37 57 88 57Q124 57 145 81L147 62H198V246H145V226Q125 251 88 251C37 251 0 211 0 154ZM54 154C54 182 73 202 100 202C127 202 146 182 146 154C146 126 127 106 100 106C73 106 54 126 54 154Z",
  },
  { x: 432, d: "M0 62H59L101 186L142 62H200L129 246H71Z" },
  { x: 628, d: e },
  { x: 831, d: e },
  {
    x: 1039,
    d: "M0 246V62H51L54 83C67 66 87 57 111 57C155 57 181 87 181 135V246H126V146C126 119 113 106 92 106C70 106 55 122 55 149V246Z",
  },
];

interface WordmarkProps {
  letterProgress: MotionValue<number>;
  containerRef: RefObject<HTMLDivElement>;
}

export default function Wordmark({
  letterProgress,
  containerRef,
}: WordmarkProps) {
  return (
    <m.div
      ref={containerRef}
      style={{ "--letters": letterProgress } as MotionStyle}
      className={styles.reveal}
    >
      <div className={styles.edge} aria-hidden="true">
        <svg
          viewBox="0 -28 1220 212"
          className={styles.wordmark}
          fill="currentColor"
          fillRule="evenodd"
        >
          {letters.map(({ x, d }, index) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d={d} style={{ "--index": index } as CSSProperties} />
            </g>
          ))}
        </svg>
      </div>
      <p className={styles.thanks}>
        Thanks for scrolling all the way to the end.
      </p>
    </m.div>
  );
}
