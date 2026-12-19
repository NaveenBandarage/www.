import {
  m,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useMotionStyle } from "./motion";
import css from "./fluid.module.css";

// Each outline fills a 100 × 128 cell. The side bearings move with the
// neighbouring glyph, so even a very wide letter leaves room for the others.
const ink = {
  "0": "M2 65C2 26 14 2 50 2C85 2 98 25 98 63C98 103 85 126 49 126C15 126 2 104 2 65ZM42 64C42 103 57 103 57 64C57 25 42 25 42 64Z",
  "1": "M10 32C16 18 42 2 63 2C86 2 90 16 90 61C90 118 87 126 60 126C31 126 31 114 31 84C31 66 35 58 28 60C9 68 1 50 10 32Z",
  "2": "M3 34C3 11 26 2 50 2C80 2 97 17 97 42C97 74 54 84 57 90C60 96 98 79 98 105C98 124 82 126 52 126C14 126 2 123 2 103C2 75 54 57 51 46C48 37 39 53 21 53C9 53 3 46 3 34Z",
  "3": "M4 24C4 10 21 2 49 2C82 2 96 16 96 35C96 52 78 57 78 61C78 65 98 67 98 89C98 115 77 126 47 126C20 126 2 114 2 98C2 76 45 96 46 86C47 79 15 85 15 63C15 43 47 46 45 40C43 32 4 47 4 24Z",
  "4": "M2 76C2 57 21 9 35 4C54 -3 67 9 59 27C50 45 30 68 43 68C62 68 55 33 78 33C96 33 98 48 98 76C98 111 94 126 75 126C51 126 61 101 51 101C23 101 2 103 2 76Z",
  "5": "M5 41C5 9 9 2 50 2C83 2 96 5 96 22C96 42 43 31 43 41C43 47 98 32 98 83C98 113 75 126 44 126C18 126 2 117 2 102C2 78 48 97 49 84C50 72 23 86 10 72C5 66 5 53 5 41Z",
  "6": "M2 72C2 26 32 2 68 2C86 2 93 9 93 21C93 38 51 36 51 45C51 50 98 34 98 82C98 110 81 126 50 126C17 126 2 107 2 72ZM42 83C42 102 59 102 59 83C59 66 42 66 42 83Z",
  "7": "M3 22C3 5 17 2 50 2C84 2 98 6 98 27C98 48 76 113 58 122C35 135 9 118 21 90C35 58 56 45 49 42C42 39 3 54 3 22Z",
  "8": "M5 34C5 16 20 2 50 2C82 2 95 16 95 34C95 53 82 56 82 60C82 65 98 70 98 90C98 113 80 126 50 126C18 126 2 112 2 90C2 68 18 66 18 60C18 54 5 54 5 34ZM43 39C43 54 57 54 57 39C57 24 43 24 43 39ZM41 86C41 104 59 104 59 86C59 69 41 69 41 86Z",
  "9": "M98 56C98 101 68 126 32 126C14 126 7 119 7 107C7 90 49 92 49 83C49 78 2 94 2 46C2 18 19 2 50 2C83 2 98 21 98 56ZM58 45C58 26 41 26 41 45C41 62 58 62 58 45Z",
  "‘": "M2 82C2 39 35 2 74 2C97 2 102 20 87 34C72 48 57 50 59 56C61 62 94 50 97 84C100 116 81 126 48 126C13 126 2 112 2 82Z",
  Z: "M4 26C4 6 20 2 49 2C78 2 96 3 97 22C99 46 51 74 54 80C57 86 96 67 98 99C100 123 83 126 53 126C25 126 2 124 2 103C2 79 47 53 43 46C40 41 4 56 4 26Z",
  E: "M2 65C2 16 6 2 52 2C79 2 97 6 97 24C97 45 57 40 57 48C57 55 89 44 89 63C89 83 56 74 56 81C56 89 98 79 98 103C98 123 76 126 48 126C6 126 2 114 2 65Z",
  N: "M2 68C2 18 5 2 23 2C47 2 51 55 58 53C66 51 51 2 77 2C96 2 98 22 98 67C98 114 94 126 78 126C57 126 47 76 40 78C33 80 49 126 22 126C4 126 2 109 2 68Z",
  A: "M2 101C2 69 17 2 49 2C82 2 98 74 98 104C98 136 70 128 59 112C53 104 47 103 41 112C25 134 2 129 2 101ZM43 68C43 80 58 80 57 68C56 47 43 46 43 68Z",
  I: "M3 69C3 19 12 2 51 2C89 2 97 20 97 60C97 111 90 126 48 126C9 126 3 112 3 69Z",
  R: "M2 64C2 21 7 2 45 2C96 2 110 43 84 68C73 78 98 83 98 108C98 130 71 133 55 110C49 102 46 95 43 98C38 102 46 126 23 126C4 126 2 109 2 64ZM41 44C41 56 45 58 54 52C64 45 59 34 47 34C42 34 41 38 41 44Z",
  F: "M2 67C2 18 6 2 53 2C82 2 98 7 98 25C98 51 55 39 55 49C55 57 90 43 90 69C90 93 59 81 55 91C52 100 58 126 28 126C6 126 2 110 2 67Z",
  L: "M2 64C2 18 5 2 31 2C74 2 48 74 62 76C71 78 98 66 98 99C98 122 81 126 48 126C6 126 2 116 2 64Z",
  O: "M2 65C2 24 17 2 51 2C82 2 98 21 98 63C98 109 81 126 48 126C16 126 2 107 2 65ZM43 64C43 91 57 90 57 64C57 38 43 37 43 64Z",
  W: "M2 33C2 -10 30 -6 32 26C34 55 37 57 40 34C43 9 57 10 60 34C63 58 67 53 68 26C70 -7 98 -9 98 32C98 79 94 126 72 126C54 126 56 94 50 94C44 94 46 126 27 126C7 126 2 80 2 33Z",
  S: "M5 39C5 11 29 2 54 2C82 2 98 14 96 33C94 54 56 34 55 42C54 50 98 52 98 88C98 115 75 126 46 126C19 126 1 116 2 95C4 71 46 94 46 85C46 77 5 73 5 39Z",
  T: "M2 31C2 8 17 2 51 2C83 2 98 7 98 30C98 53 75 45 74 56C73 68 86 126 50 126C14 126 27 66 26 56C25 45 2 55 2 31Z",
  H: "M2 66C2 15 5 2 24 2C52 2 37 46 50 46C63 46 48 2 77 2C97 2 98 19 98 65C98 114 95 126 76 126C48 126 62 82 50 82C37 82 52 126 23 126C4 126 2 111 2 66Z",
  U: "M2 50C2 14 5 2 24 2C58 2 35 77 50 77C65 77 42 2 76 2C95 2 98 18 98 51C98 98 90 126 49 126C9 126 2 98 2 50Z",
  M: "M2 83C2 31 6 2 27 2C46 2 43 34 50 34C57 34 54 2 73 2C94 2 98 33 98 84C98 115 96 126 81 126C61 126 72 81 65 81C58 81 66 115 50 115C34 115 42 81 35 81C27 81 39 126 19 126C4 126 2 114 2 83Z",
  P: "M2 66C2 16 6 2 46 2C82 2 98 17 98 48C98 82 74 87 57 89C43 90 58 126 26 126C5 126 2 109 2 66ZM41 45C41 56 45 58 54 54C66 48 60 34 47 34C42 34 41 39 41 45Z",
  Y: "M3 29C-1 -5 32 -7 42 19C48 35 51 39 57 20C66 -7 100 -5 97 27C94 59 72 65 74 83C77 113 70 126 49 126C27 126 23 112 25 84C27 64 6 57 3 29Z",
};

export type CoverWord = "ZEN" | "AIR" | "FLOW" | "REST" | "HUM" | "PLAY";

const spring = { duration: 0.3, bounce: 0 };

function Glyph({
  letter,
  index,
  count,
  focus,
  fold,
}: {
  letter: keyof typeof ink;
  index: number;
  count: number;
  focus: MotionValue<number>;
  fold: MotionValue<number>;
}) {
  const transform = useTransform(() => {
    // Displace shared cell boundaries, pinning the two outside edges.
    const point = focus.get();
    const edge = (n: number) =>
      n === 0 || n === count
        ? 0
        : Math.sin(Math.PI * Math.max(-1, Math.min(1, (n - point) / 1.5))) *
          0.2;
    const left = edge(index),
      right = edge(index + 1);
    const shift = (left + right) / 2;
    // While pressed, tuck adjacent pairs into the same column.
    const t = fold.get();
    const paired = count > 1 && (count === 4 || index < 2);
    const side = index % 2 ? -1 : 1;
    const x = shift * (1 - t) + t * (paired ? side * 0.5 : -0.16);
    const y = paired ? -side * t * 0.25 : 0;
    const width = 1 + (right - left) * (1 - t) + (paired ? 0.35 : 0.16) * t;
    const height =
      1 - (right - left) * 0.3 * (1 - t) - (paired ? 0.52 : 0.08) * t;
    const angle = shift * 12 * (1 - t) + side * 4 * t;
    return `translate(${x * 100}%,${y * 100}%) scale(${width},${height}) rotate(${angle}deg)`;
  });
  return (
    <m.span style={{ transform }}>
      <Letter letter={letter} />
    </m.span>
  );
}

function Letter({ letter }: { letter: keyof typeof ink }) {
  return (
    <svg viewBox="0 0 100 128" preserveAspectRatio="none">
      <path d={ink[letter]} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export default function FluidType({
  word,
  active = false,
}: {
  word: CoverWord | "‘‘" | number;
  active?: boolean;
}) {
  const { glide, reduced } = useMotionStyle();
  const text = String(word);
  if (!active || reduced) {
    return (
      <div className={css.type} aria-hidden="true">
        {Array.from(text, (letter, i) => (
          <span key={i}>
            <Letter letter={letter as keyof typeof ink} />
          </span>
        ))}
      </div>
    );
  }
  return <InteractiveType text={text} glide={glide} />;
}

function InteractiveType({ text, glide }: { text: string; glide: boolean }) {
  const target = useMotionValue(-1);
  const response = glide ? { duration: 0.4, bounce: 0 } : spring;
  const focus = useSpring(target, response);
  const fold = useSpring(0, response);
  const reset = () => {
    target.set(-1);
    fold.set(0);
  };
  return (
    <div
      className={css.type}
      aria-hidden="true"
      onPointerMove={(e) => {
        if (
          e.pointerType !== "mouse" ||
          e.buttons ||
          !matchMedia("(hover: hover) and (pointer: fine)").matches
        )
          return;
        const box = e.currentTarget.getBoundingClientRect();
        target.set(((e.clientX - box.left) / box.width) * text.length);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        fold.set(1);
      }}
      onPointerLeave={reset}
      onPointerUp={reset}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      {Array.from(text, (letter, i) => (
        <Glyph
          key={i}
          letter={letter as keyof typeof ink}
          index={i}
          count={text.length}
          focus={focus}
          fold={fold}
        />
      ))}
    </div>
  );
}
