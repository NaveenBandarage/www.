import { useInView } from "framer-motion";
import { useContext, useEffect, useRef, type CSSProperties } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import { IntroPendingContext } from "../SignatureIntro";
import { enableBrushing } from "./brushing";
import styles from "./bouquet.module.css";

interface Flower {
  name: string;
  root: [number, number];
  stem: string;
  leaves: string;
  position: string;
  petals: string;
  delay: number;
}

interface HomeBouquetProps {
  className?: string;
}

const petals = {
  aster:
    "M-2-3C-12-16-4-24 0-7C3-26 13-19 5-4C20-16 25-6 7-1C25 2 21 12 6 4C18 18 8 24 3 7C3 24-8 24-3 7C-14 22-24 14-7 4C-25 10-26-1-7-1C-26-7-17-17-2-3Z",
  cosmos:
    "M-4-5C-15-25 0-32 4-9C13-30 29-20 10-4C35-12 37 5 11 4C36 15 22 30 8 10C15 36-6 37-4 10C-17 34-33 20-10 5C-36 11-41-7-11-5C-34-20-22-34-4-5Z",
  daisy:
    "M-2-4C-8-21 1-25 3-6C9-24 18-18 7-4C23-13 28-4 8 1C31 3 24 14 7 5C22 21 11 24 3 8C5 29-7 28-3 7C-14 23-23 15-7 3C-26 10-29-2-8-2C-25-10-20-19-2-4Z",
  buttercup:
    "M-3-4C-13-19 6-24 5-6C18-19 28-1 8 2C27 8 12 25 3 7C0 28-18 19-7 5C-28 8-23-11-3-4Z",
  anemone:
    "M-3-4C-13-20 5-23 5-5C20-18 26 1 7 2C25 12 8 23 2 8C-3 26-20 15-6 4C-27 5-21-13-3-4Z",
};

// Short arching stems leave the first row of links in the foreground.
const wildflowers: Flower[] = [
  {
    name: "daisy",
    root: [46, 102],
    stem: "C46 72 42 55 23 43",
    leaves: "M43 79Q27 75 24 64Q38 66 43 79 M36 56Q39 48 35 41Q30 49 36 56",
    position: "translate(22 42) rotate(-20) scale(.49)",
    petals: petals.daisy,
    delay: 220,
  },
  {
    name: "aster",
    root: [47, 102],
    stem: "C49 68 51 39 73 20",
    leaves: "M52 65Q42 59 45 44Q54 53 52 65 M57 43Q65 34 76 37Q67 46 57 43",
    position: "translate(74 19) rotate(15) scale(.7)",
    petals: petals.aster,
    delay: 125,
  },
  {
    name: "buttercup",
    root: [49, 101],
    stem: "C51 78 74 58 103 56",
    leaves: "M67 70Q64 58 72 51Q75 63 67 70 M80 62Q90 60 97 69Q85 71 80 62",
    position: "translate(105 56) rotate(22) scale(.52)",
    petals: petals.buttercup,
    delay: 395,
  },
  {
    name: "cosmos",
    root: [148, 103],
    stem: "C144 68 152 42 138 30",
    leaves:
      "M147 76Q132 69 131 54Q145 60 147 76 M147 54Q151 44 160 42Q157 53 147 54",
    position: "translate(136 28) rotate(-12) scale(.57)",
    petals: petals.cosmos,
    delay: 310,
  },
  {
    name: "anemone",
    root: [149, 102],
    stem: "C150 84 165 59 188 52",
    leaves:
      "M159 75Q153 67 159 59Q164 64 159 75 M171 62Q182 61 187 68Q177 69 171 62",
    position: "translate(189 51) rotate(20) scale(.5)",
    petals: petals.anemone,
    delay: 535,
  },
  {
    name: "meadow daisy",
    root: [228, 102],
    stem: "C228 75 228 43 213 22",
    leaves:
      "M228 78Q212 70 211 61Q224 64 228 78 M225 52Q232 37 240 37Q238 49 225 52 M222 41Q210 42 202 34Q213 32 222 41",
    position: "translate(212 21) rotate(-18) scale(.62)",
    petals: petals.daisy,
    delay: 435,
  },
  {
    name: "field aster",
    root: [231, 101],
    stem: "C235 70 254 46 278 39",
    leaves:
      "M238 77Q247 64 261 72Q249 79 238 77 M251 56Q246 47 252 39Q256 48 251 56",
    position: "translate(280 38) rotate(12) scale(.56)",
    petals: petals.aster,
    delay: 615,
  },
];

export default function HomeBouquet({ className }: HomeBouquetProps) {
  const bouquet = useRef<SVGSVGElement>(null);
  const visible = useInView(bouquet, { amount: 0.25 });
  const reducedMotion = useReducedMotion();
  const introPending = useContext(IntroPendingContext);

  useEffect(() => {
    if (!visible || reducedMotion || introPending || !bouquet.current) return;
    return enableBrushing(bouquet.current);
  }, [visible, reducedMotion, introPending]);

  return (
    <svg
      ref={bouquet}
      className={`${styles.ink} ${className ?? ""}`}
      data-waiting={!visible || undefined}
      aria-hidden="true"
      viewBox="0 0 306 104"
      fill="none"
      focusable="false"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {wildflowers.map(
        ({ name, root: [x, y], stem, leaves, position, petals, delay }) => (
          <g
            key={name}
            data-flower=""
            style={
              {
                "--stem-delay": `${delay}ms`,
                transformOrigin: `${x}px ${y}px`,
              } as CSSProperties
            }
          >
            <path
              className={styles.stem}
              d={`M${x} ${y}${stem}`}
              pathLength="1"
            />
            <path className={styles.leaves} d={leaves} pathLength="1" />
            <g transform={position}>
              <g className={styles.bloom}>
                <path className={styles.petals} d={petals} pathLength="1" />
                <circle className={styles.center} r="3.6" />
                <path className={styles.pollen} d="M-1 1h.1M1-1h.1" />
              </g>
            </g>
          </g>
        ),
      )}
    </svg>
  );
}
