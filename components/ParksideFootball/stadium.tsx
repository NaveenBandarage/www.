import { useEffect, useRef, type CSSProperties } from "react";
import { ballPosition, Game, lengthOf, widthOf, teams } from "./game";
import styles from "./game.module.css";

const glyphs: Record<string, number[]> = {
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 16, 30, 1, 1, 30],
  "6": [14, 16, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 1, 14],
  ":": [0, 0, 4, 0, 4, 0, 0],
};

function Lamps({ value }: { value: string }) {
  const pixels: string[] = [];
  let left = 0;
  for (const char of value) {
    glyphs[char].forEach((bits, row) => {
      for (let i = 0; i < 5; i++)
        if (bits & (16 >> i)) {
          pixels.push(
            "M" +
              (left + i * 5 - (char === ":" ? 10 : 0)) +
              " " +
              row * 5 +
              "h4v4h-4z",
          );
        }
    });
    left += char === ":" ? 10 : 30;
  }
  return (
    <svg viewBox={"0 0 " + (left - 6) + " 34"} role="img" aria-label={value}>
      <path fill="currentColor" d={pixels.join("")} />
    </svg>
  );
}

export function Logo({ rival }: { rival?: number }) {
  if (rival) {
    const team = teams[rival];
    const icon = [
      "",
      "M17 3H28L21 12H29L10 30L15 18H8Z",
      "M2 5L10 10H26L34 5L31 15L26 17L23 27H13L10 17L5 15ZM11 14L16 18V14ZM25 14L20 18V14Z",
      "M5 4L18 9L31 4L29 20L18 29L7 20ZM9 11L11 18H16V13ZM27 11L25 18H20V13Z",
      "M3 22L11 18L12 4Q21 6 25 16L34 21L22 23L15 29L16 23ZM6 25L12 27L9 29Z",
    ][rival];
    return (
      <svg viewBox="0 0 36 32" aria-hidden="true">
        <path
          fill={team.trim}
          stroke="#17223a"
          strokeWidth="1.5"
          d={icon}
          fillRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 32" aria-hidden="true">
      {rival === 0 ? (
        <>
          <path
            fill="#fff4cf"
            d="M1 1L14 7H22L35 1L32 17L34 22L18 32L2 22L4 17Z"
          />
          <path
            fill="#ff682c"
            d="M3 4L13 9H23L33 4L30 16L32 20L24 19L18 28L12 19L4 20L6 16Z"
          />
          <path
            fill="#171f3b"
            d="M6 8L12 11L8 14ZM30 8L24 11L28 14ZM10 15L16 18L15 20L11 19ZM26 15L20 18L21 20L25 19ZM14 25H22L18 30Z"
          />
        </>
      ) : (
        <>
          <path fill="#9bf5ff" d="M0 4L28 9L33 25L3 27L12 22L0 18L13 15Z" />
          <circle cx="23" cy="17" r="12" fill="white" />
          <circle cx="23" cy="17" r="9" fill="#235be0" />
          <path
            fill="#ffda45"
            d="M23 8L26 14L33 15L27 19L29 26L23 22L17 26L19 19L13 15L20 14Z"
          />
        </>
      )}
    </svg>
  );
}

function paintMap(c: CanvasRenderingContext2D, g: Game) {
  const goal = lengthOf(g),
    sideline = widthOf(g),
    yards = 270 / goal;
  const scaleX = c.canvas.clientWidth / 300 || 1;
  const scaleY = c.canvas.clientHeight / 96 || 1;
  const r = g.pro
    ? Math.max(2, Math.min(4, 2.4 / scaleX))
    : Math.min(7, Math.max(3, 3 / scaleX));
  const ry = (r * scaleX) / scaleY;
  c.fillStyle = "#102c29";
  c.fillRect(0, 0, 300, 96);
  const plot = ({ x, y }: { x: number; y: number }) => [
    15 + yards * y,
    48 + (x * 44) / sideline,
  ];
  c.fillStyle = "#214338";
  for (const a of [0, 285]) c.fillRect(a, 0, 15, 96);
  for (let i = 0; i <= goal; i += 5) {
    c.fillStyle = i % 10 ? "#245040" : "#497663";
    c.fillRect(15 + yards * i, 0, 1.5, 96);
  }
  if (!g.kickoff) {
    c.fillStyle = "#58bfff";
    c.fillRect(15 + yards * g.line, 0, 2, 96);
    c.fillStyle = "#ffda41";
    c.fillRect(15 + yards * g.target, 0, 2, 96);
  }
  for (const [idx, p] of [...g.attack, ...g.defense].entries()) {
    const [x, y] = plot(p);
    const user = idx >= g.attack.length === !!g.offense;
    const selected =
      user &&
      idx % g.attack.length ===
        (g.offense ? g.selected : (g.pass?.receiver ?? g.runner));
    if (selected) {
      c.strokeStyle = "#71fcff";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x, y, r * 1.9, ry * 1.9, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = user ? "#4faeff" : teams[g.opponent].kit;
    c.beginPath();
    c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  const [x, y] = plot(ballPosition(g));
  if (g.pass || g.kickoff === "air") {
    const [tx, ty] = plot(g.pass?.end ?? { x: g.lane * 6, y: g.landing });
    c.strokeStyle = "#ffe675";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tx, ty);
    c.moveTo(tx - 4, ty - 5);
    c.lineTo(tx + 4, ty + 5);
    c.moveTo(tx - 4, ty + 5);
    c.lineTo(tx + 4, ty - 5);
    c.stroke();
  }
  c.strokeStyle = "#ffdb39";
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(x, y, r * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
  c.stroke();
}

interface Props {
  game: Game;
  paused: boolean;
  play: number;
  ready: boolean;
}
export default function Stadium({ game: g, paused, play, ready }: Props) {
  const map = useRef<HTMLCanvasElement>(null);
  const live = g.phase === "live";
  useEffect(() => {
    const c = map.current!.getContext("2d")!;
    let frame: number;
    function loop() {
      paintMap(c, g);
      if ((live || (ready && !g.huddle && g.motionTarget != null)) && !paused)
        frame = requestAnimationFrame(loop);
    }
    loop();
    const observer = new ResizeObserver(() => paintMap(c, g));
    observer.observe(c.canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [
    g,
    live,
    paused,
    play,
    ready,
    g.huddle,
    g.special,
    g.flipped,
    g.motionTarget,
    g.cushion,
    g.front,
    g.shell,
    g.selected,
    g.protection,
  ]);
  const goal = lengthOf(g);
  const time = Math.ceil(g.clock);
  const clock =
    Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0");
  const down = ["", "1st", "2nd", "3rd", "4th"][g.down];
  function team(i: number) {
    const rival = teams[g.opponent];
    const name = i ? rival.name : "Comets";
    return (
      <div className={i ? styles.foxes : styles.comets}>
        {g.stats && (
          <div className={styles.teamStats} aria-label={name + " game stats"}>
            <span>
              Yards <b>{g.stats[i].yards}</b>
            </span>
            <span>
              Pass{" "}
              <b>
                {g.stats[i].completions}/{g.stats[i].attempts}
              </b>
            </span>
            <span>
              Sacks <b>{g.stats[i].sacks}</b>
            </span>
          </div>
        )}
        <div
          className={styles.crest}
          style={
            i
              ? ({
                  "--kit": rival.kit,
                  "--shade": rival.shade,
                } as CSSProperties)
              : undefined
          }
        >
          <Logo rival={i ? g.opponent : undefined} />
          <span>{name}</span>
        </div>
        <div className={styles.points}>
          <Lamps value={String(g.score[i]).padStart(2, "0")} />
          <b>
            <i
              data-lit={i === g.offense}
              aria-label={i === g.offense ? "Possession" : undefined}
            />
            {i ? "Away · CPU" : "Home · You"}
          </b>
        </div>
      </div>
    );
  }
  return (
    <section
      className={styles.stadium}
      aria-label="Scoreboard"
      style={{ "--rival": teams[g.opponent].shade } as CSSProperties}
    >
      {team(0)}
      <div className={styles.centerBoard}>
        <div className={styles.clock}>
          <span>{g.drill ? "Rep" : "Q" + g.quarter}</span>
          <Lamps
            value={g.drill ? String(g.reps + 1).padStart(2, "0") : clock}
          />
          <span>
            {g.phase === "final" ? "Final" : g.offense ? "DEF" : "OFF"}
          </span>
        </div>
        <canvas
          width="300"
          height="96"
          ref={map}
          aria-label="Overhead view of the field, play moves right"
        />
        <div className={styles.down}>
          {g.phase === "final" ? (
            "Full time"
          ) : g.conversion ? (
            g.kick ? (
              "Extra point"
            ) : (
              "Two-point try"
            )
          ) : g.special && !g.kickoff && g.phase === "live" && !g.kick ? (
            <>
              Fake!{" "}
              <span>
                {down} &amp; {g.target - g.line}
              </span>
            </>
          ) : g.kickoff ? (
            <>
              {g.pickReturn
                ? "Interception"
                : g.kickoff === "return"
                  ? "Return"
                  : g.puntFrom
                    ? "Punt"
                    : "Kickoff"}
              <span>{g.offense ? teams[g.opponent].name : "Comets"}</span>
            </>
          ) : (
            <>
              <span>
                Down <b>{down}</b>
              </span>
              <span>
                To go <b>{g.target === goal ? "Goal" : g.target - g.line}</b>
              </span>
              <span>
                Ball{" "}
                <b>
                  {g.line === goal / 2
                    ? "Mid"
                    : (g.line < goal / 2 ? "Own " : "Opp ") +
                      Math.min(g.line, goal - g.line)}
                </b>
              </span>
            </>
          )}
        </div>
      </div>
      {team(1)}
    </section>
  );
}
