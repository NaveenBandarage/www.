import { type Game, teams } from "./game";
import styles from "./game.module.css";

interface ControlsProps {
  game: Game;
}

function Keys({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl>
        {rows.map(([key, action]) => (
          <div key={action}>
            <dt>{key}</dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function Controls({ game }: ControlsProps) {
  const { pro, quarterSeconds, stats } = game;
  return (
    <>
      <h2>
        Time out <span>{pro ? "Pro 11v11" : "Park 5v5"}</span>
      </h2>
      {stats && (
        <table className={styles.boxScore} aria-label="Game stats">
          <thead>
            <tr>
              <th>Team</th>
              <th>Yards</th>
              <th>Pass</th>
              <th>Run yd</th>
              <th>Sacks</th>
              <th>INT</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s, i) => (
              <tr key={i}>
                <th>{i ? teams[game.opponent].name : "Comets"}</th>
                <td>{s.yards}</td>
                <td>
                  {s.completions}/{s.attempts}
                </td>
                <td>{s.rushYards}</td>
                <td>{s.sacks}</td>
                <td>{s.picks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className={styles.guide}>
        <Keys
          title="Playbook"
          rows={[
            ["← →", "Browse play groups"],
            ["1–6", "Choose a play"],
            ...(pro ? [["Y", "Next page of plays"]] : []),
            ["Space", "Coach’s pick, then snap"],
            ["Q", "Reopen the playbook"],
            ...(pro ? [["G", "Group offense by formation"]] : []),
            ["1–3", "Change play at the line"],
            ["P", "Replay the last down"],
          ]}
        />
        <Keys
          title="Offense"
          rows={[
            ["C", "Slide protection" + (pro ? " or use Max" : "")],
            ["F", "Flip the play"],
            [pro ? "Z X B N M" : "Z X", "Change routes before the snap"],
            [pro ? "1–5" : "1–2", "Pass or click a receiver"],
            ...(pro
              ? [
                  ["Shift + #", "Lob over coverage"],
                  ["V", "Send the slot across"],
                  ["J", "Tuck the ball and run"],
                  ["E", "Auto pass · press again to cancel"],
                ]
              : []),
          ]}
        />
        <Keys
          title="Movement & defense"
          rows={[
            ["WASD / ↑↓←→", "Move your player"],
            ["Space / J", "Sprint or spin as the runner"],
            ["R", "Switch or click before snap"],
            ["C / V", "Set corner depth or front"],
            ...(pro
              ? [
                  ["H", "Show two high or bluff a blitz"],
                  ["E", "Shed a block while rushing"],
                ]
              : []),
            ["Space", "Dive or swat on green"],
          ]}
        />
        <Keys
          title="Special teams"
          rows={[
            ["1–3", "Choose a kickoff lane"],
            ["K", "Punt or field goal inside the " + (pro ? 38 : 30)],
            ["2 / 3", "Fake pass or fake run"],
            ["Space", "Lock aim, then power"],
            ["Space", "Fair catch on a punt"],
          ]}
        />
      </div>
      <details>
        <summary>Rules &amp; coaching tips</summary>
        <p>
          You’re the blue Comets. Gain 10 yards in four downs.{" "}
          {pro
            ? "A touchdown scores six. Kick with K for one more or run a play from the two for two points."
            : "A touchdown scores seven."}{" "}
          A field goal scores three and a safety scores two. Each of your four
          quarters lasts {Math.floor(quarterSeconds / 60)}:
          {String(quarterSeconds % 60).padStart(2, "0")}. The clock pauses
          between plays.
        </p>
        <p>
          The Counters tab suggests answers to the last call. Green receivers
          have a passing window. Throw before crossing the blue line. The gold
          icon follows the ball. Catches are automatic. Release the movement
          keys to follow your blockers or let the nearest defender pursue.
        </p>
        {pro && (
          <p>
            Gold receiver numbers suggest a lob over a defender. Hold Shift and
            press the number. Before the snap, E turns auto pass on or off for
            future pass plays. After the snap, E changes it for this down only.
            Choose a receiver yourself to override it. Against a crowded line
            the back may block briefly, then release. Max keeps the back in for
            the whole play. It’s unavailable in Empty, where all five targets
            line up wide. Try a quick slant or screen when pressure is coming.
            On defense, repeated blitzes lead to quicker throws. Use H to show
            pressure before dropping into coverage. Use a wide front or Contain
            to force outside runs back toward the linebackers.
          </p>
        )}
      </details>
    </>
  );
}
