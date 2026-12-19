import { useState } from "react";
import type { Drill, Game } from "./game";
import { books as parkBooks, teams } from "./playbook.mjs";
import { proBooks } from "./proBook.mjs";
import {
  average,
  conversions,
  outcome,
  reviewSide,
  coachingRead,
  counterFor,
  scoringStory,
  type Rep,
} from "./review";
import FullArt from "./fullArt";
import PlayArt from "./playArt";
import styles from "./postgame.module.css";

interface PostgameProps {
  game: Game;
  title: string;
  practice: (drill: Drill, call: number) => void;
}
function down(r: Rep) {
  return (
    "Q" +
    r.quarter +
    " · " +
    ["", "1st", "2nd", "3rd", "4th"][r.down] +
    " & " +
    r.need
  );
}
const sides = [0, 1] as const;
export default function Postgame({ game, title, practice }: PostgameProps) {
  const [tab, setTab] = useState(0);
  const [unit, setUnit] = useState(0);
  const { reps, points, partial } = game.log;
  const opponent = teams[game.opponent].name;
  const books = game.pro ? proBooks : parkBooks;
  const call = (side: number, id: number) => String(books[side][id][0]);
  const units = sides.map((s) => reviewSide(game, s));
  const data = sides.map((s) => units[s]?.rows ?? []);
  const counts = game.stats;
  const latest = reps
    .filter((r) => unit === 0 || unit === r.side + 1)
    .reverse();
  return (
    <section aria-label="Postgame report" className={styles.panel}>
      <header>
        <h2>{title}</h2>
        <div role="group" aria-label="Postgame views">
          {["Coach", "Stats", "Play log"].map((name, i) => (
            <button
              key={name}
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </header>
      <div key={tab} className={styles.scroll} tabIndex={0}>
        {tab === 0 && (
          <>
            <p className={styles.summary}>{scoringStory(game, opponent)}</p>
            <div className={styles.cards}>
              {sides.map((s) => {
                const part = units[s];
                const label = s ? "Defense" : "Offense";
                if (!part)
                  return (
                    <article key={s}>
                      <h3>{label}</h3>
                      <p>No scrimmage downs to review.</p>
                    </article>
                  );
                const {
                  example,
                  answer,
                  against,
                  drill,
                  best,
                  pressure,
                  rows,
                  sacks,
                  big,
                  checks,
                  lesson,
                } = part;
                const bestName =
                  best && call(s, s ? best[0].defense : best[0].attack);
                const ownCall = call(s, s ? example.defense : example.attack);
                return (
                  <article key={s} data-unit={s}>
                    <h3>
                      {label} <small>{rows.length} snaps</small>
                    </h3>
                    {best && (
                      <p>
                        <b>{bestName}</b> {s ? "allowed" : "gained"}{" "}
                        {average(best)} yd per play over {best.length}{" "}
                        {best.length === 1 ? "snap" : "snaps"}.
                      </p>
                    )}
                    <p>
                      Against <b>{call(1 - s, against)}</b> · {part.text}
                    </p>
                    <p className={styles.detail}>
                      {down(example)} · {ownCall} · {outcome(example)}
                    </p>
                    {pressure.length > 0 && (
                      <p>
                        {s ? "Your blitzes" : "Against the blitz"} · {sacks}{" "}
                        {sacks === 1 ? "sack" : "sacks"} and {big}{" "}
                        {big === 1 ? "gain" : "gains"} of 10+ on{" "}
                        {pressure.length}{" "}
                        {pressure.length === 1 ? "snap" : "snaps"}.
                        {checks > 0
                          ? " Their QB changed the call " + checks + "×."
                          : ""}{" "}
                        {lesson}
                      </p>
                    )}
                    {answer != null && (
                      <div className={styles.lab}>
                        <div>
                          {game.pro ? (
                            <FullArt index={answer} defense={!!s} />
                          ) : (
                            <PlayArt
                              index={answer}
                              defense={!!s}
                              special={false}
                              goalKick={false}
                            />
                          )}
                        </div>
                        <section>
                          <b>
                            {ownCall === call(s, answer)
                              ? part.costly
                                ? "Practice"
                                : "Keep"
                              : "Try"}{" "}
                            {call(s, answer)}
                          </b>
                          <p>{coachingRead(game, example, answer)}</p>
                          {game.pro && (
                            <button onClick={() => practice(drill, answer)}>
                              Practice this {s ? "defense" : "play"} →
                            </button>
                          )}
                        </section>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            <p className={styles.note}>
              Only scrimmage downs count toward the play breakdown. Scoring
              includes kicks, returns and conversions.
            </p>
          </>
        )}
        {tab === 1 && (
          <>
            {!partial && (
              <table aria-label="Points by quarter">
                <thead>
                  <tr>
                    {["Scoring", "Q1", "Q2", "Q3", "Q4", "Final"].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sides.map((s) => (
                    <tr key={s}>
                      <th>{s ? opponent : "Comets"}</th>
                      {points[s].map((n, i) => (
                        <td key={i}>{n}</td>
                      ))}
                      <td>
                        <b>{game.score[s]}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <table aria-label="Team comparison">
              <thead>
                <tr>
                  <th>Team stats</th>
                  <th>Comets</th>
                  <th>{opponent}</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Net yards", ...counts.map((c) => c.yards)],
                  [
                    "Yards per snap",
                    ...counts.map((c) =>
                      c.snaps ? (c.yards / c.snaps).toFixed(1) : "—",
                    ),
                  ],
                  [
                    "Passes completed",
                    ...counts.map((c) =>
                      c.attempts ? c.completions + "/" + c.attempts : "—",
                    ),
                  ],
                  [
                    "Rushes / yards",
                    ...counts.map((c) => c.rushes + " / " + c.rushYards),
                  ],
                  ["Third downs", ...data.map((rows) => conversions(rows, 3))],
                  ["Fourth downs", ...data.map((rows) => conversions(rows, 4))],
                  ["Sacks made", ...counts.map((c) => c.sacks)],
                  ["Interceptions made", ...counts.map((c) => c.picks)],
                  [
                    "Gains of 10+ yards",
                    ...data.map(
                      (rows) => rows.filter((r) => r.yards >= 10).length,
                    ),
                  ],
                ].map(([name, a, b]) => (
                  <tr key={name}>
                    <th>{name}</th>
                    <td>{a}</td>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {partial && (
              <p className={styles.note}>
                Conversion rates and gains of 10+ start at the saved down.
              </p>
            )}
          </>
        )}
        {tab === 2 && (
          <>
            <div role="group" aria-label="Show snaps">
              {["All snaps", "Your offense", "Your defense"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={unit === i}
                  onClick={() => setUnit(i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <p className={styles.note}>
              Most recent scrimmage downs first.{" "}
              {partial ? "Includes only downs after you resumed." : ""}
            </p>
            {latest.map((r, i) => (
              <div className={styles.rep} key={i}>
                <span>
                  {down(r)} · {r.side ? "DEF" : "OFF"}
                </span>
                <span>
                  <b>{call(r.side, r.side ? r.defense : r.attack)}</b> vs{" "}
                  {call(1 - r.side, r.side ? r.attack : r.defense)}
                  {r.assisted
                    ? " · Auto pass"
                    : r.checked
                      ? " · CPU audible"
                      : ""}
                </span>
                <strong>{outcome(r)}</strong>
                {game.pro && (
                  <button
                    onClick={() => {
                      const { drill, answer } = counterFor(game, r);
                      practice(drill, answer);
                    }}
                  >
                    Try counter →
                  </button>
                )}
              </div>
            ))}
            {!latest.length && <p>No scrimmage downs recorded.</p>}
          </>
        )}
      </div>
    </section>
  );
}
