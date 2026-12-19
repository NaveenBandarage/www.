import { useEffect, useRef, useState } from "react";
import { type Drill, drills } from "./game";
import FullArt from "./fullArt";
import { proCalls, proGroups, proTabs, proBooks } from "./proBook.mjs";
import styles from "./game.module.css";

interface PracticeProps {
  initial?: Drill;
  close: () => void;
  start: (drill: Drill) => void;
}
export default function Practice({ initial, close, start }: PracticeProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [side, setSide] = useState<0 | 1>(initial?.side ?? 0);
  const [situation, setSituation] = useState(
    initial?.spot ? -1 : (initial?.situation ?? 0),
  );
  const [opposingCall, setOpposingCall] = useState(initial?.opposingCall ?? 12);
  const cpu = 1 - side;
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog
      className={styles.picker + " " + styles.practice}
      aria-label="Practice setup"
      ref={dialog}
      onCancel={close}
    >
      <div>
        <h2>Practice · 11v11</h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <p>
        Repeat a down with no clock. Pick the matchup or let the CPU adjust
        between snaps.
      </p>
      <section aria-label="Your side">
        {(["Offense", "Defense"] as const).map((name, i) => (
          <button
            key={name}
            aria-pressed={side === i}
            onClick={() => {
              if (i !== side) {
                setSide(i === 1 ? 1 : 0);
                setOpposingCall(i ? 0 : 12);
              }
            }}
          >
            {name}
          </button>
        ))}
      </section>
      <label>
        Situation
        <select
          value={situation}
          onChange={(e) => setSituation(Number(e.target.value))}
        >
          {initial?.spot && (
            <option value={-1}>
              From game · Down {initial.spot.down} &amp; {initial.spot.toGo}
            </option>
          )}
          {drills.map((d, i) => (
            <option key={i} value={i}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        CPU {side ? "offense" : "defense"}
        <select
          value={opposingCall}
          onChange={(e) => setOpposingCall(Number(e.target.value))}
        >
          <option value={-1}>Mix it up</option>
          {proGroups[cpu].map((group, i) => (
            <optgroup key={i} label={proTabs[cpu][i]}>
              {group.map((n) => (
                <option key={n} value={n}>
                  {proCalls[cpu][n]}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      {opposingCall >= 0 && (
        <article>
          <FullArt index={opposingCall} defense={side === 0} />
          <p>
            <strong>{proCalls[cpu][opposingCall]}</strong>
            <br />
            {String(proBooks[cpu][opposingCall][2])}
          </p>
        </article>
      )}
      <footer>
        <button
          className={styles.primary}
          onClick={() =>
            start({
              side,
              situation: situation === -1 ? initial.situation : situation,
              opposingCall,
              spot: situation === -1 ? initial.spot : undefined,
            })
          }
        >
          Start practice
        </button>
      </footer>
    </dialog>
  );
}
