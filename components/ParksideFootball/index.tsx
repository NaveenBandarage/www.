import Postgame from "./postgame";
import Portrait from "./portrait";
import Practice from "./practice";
import Replay from "./replay";
import { LastDown } from "./film";
import Controls from "./controls";
import Link from "next/link";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { useInteractionSounds } from "../InteractionSounds";
import useReducedMotion from "../../lib/useReducedMotion";
import FullArt, { KickArt } from "./fullArt";
import {
  setNames,
  setGroups,
  audibles,
  proTabs,
  proGroups,
  proBooks,
  proCalls,
  proHot,
  hotKeys,
  positions,
  offense as concepts,
} from "./proBook.mjs";
import PlayArt from "./playArt";
import {
  books as parkBooks,
  groups as parkGroups,
  sections as parkSections,
  reversible,
  specialPlays,
  directionalCoverage,
} from "./playbook.mjs";
import Stadium, { Logo } from "./stadium";
import { createField } from "./field";
import {
  levels,
  scramble,
  practice,
  toggleRead,
  toggleMotion,
  shiftSlot,
  running,
  eligible,
  targetBlocked,
  formation,
  shed,
  adjust,
  adjustments,
  crowdedFront,
  counterPlan,
  roster,
  burst,
  calls as parkCalls,
  canPass,
  hotRoutes as parkHotRoutes,
  cycleRoute,
  choose,
  Game,
  fieldGoal,
  lockKick,
  kickBook,
  kickExtraPoint,
  suggestedKick,
  signalFairCatch,
  newMatch,
  matchLengths,
  quarterLength,
  jetExchange,
  flipCoverage,
  returnLanes,
  throwWindow,
  recommendations,
  teams,
  nextDown,
  saveDown,
  restoreDown,
  snap,
  spin,
  switchPlayer,
  swatReady,
  swatActive,
  throwPass,
  tick,
} from "./game";
import styles from "./game.module.css";

const directionKeys = [
  "ArrowUp",
  "KeyW",
  "ArrowDown",
  "KeyS",
  "ArrowLeft",
  "KeyA",
  "ArrowRight",
  "KeyD",
];

const checkpointKey = "parkside.down.v1";

function readCheckpoint() {
  try {
    return sessionStorage.getItem(checkpointKey);
  } catch {
    return null;
  }
}

interface MatchProps {
  initial: Game;
  checkpoint: (data: string | null) => void;
  onFailure: (error: unknown) => void;
}

// React boundaries catch render failures. The frame loop and input handlers
// run outside React, so they also report failures to this same screen.
class MatchBoundary extends Component {
  private saved = readCheckpoint();
  private initial = newMatch();
  state = { failed: false, resume: restoreDown(this.saved) };

  private checkpoint = (data: string | null) => {
    this.saved = data;
    try {
      if (data) sessionStorage.setItem(checkpointKey, data);
      else sessionStorage.removeItem(checkpointKey);
    } catch {
      // Storage may be disabled. The in-memory copy still supports retry.
    }
  };

  private fail = (error: unknown) => {
    console.error("Parkside Football stopped", error);
    this.setState({ failed: true, resume: restoreDown(this.saved) });
  };

  componentDidCatch(error: Error) {
    this.fail(error);
  }

  private start = (match?: Game) => {
    if (!match) this.checkpoint(null);
    this.initial = match ?? newMatch();
    this.setState({ failed: false, resume: null });
  };

  render() {
    const { failed, resume } = this.state;
    if (!failed && !resume)
      return (
        <Match
          initial={this.initial}
          checkpoint={this.checkpoint}
          onFailure={this.fail}
        />
      );
    return (
      <div className={styles.game} style={{ display: "flex" }}>
        <section className={styles.pause} aria-label="Match recovery">
          <h2>{failed ? "Game interrupted" : "Resume game?"}</h2>
          {resume ? (
            <>
              <p>
                {resume.pro ? "Pro 11v11" : "Park 5v5"} · Comets{" "}
                {resume.score[0]} · {teams[resume.opponent].name}{" "}
                {resume.score[1]} · Q{resume.quarter}
              </p>
              <p>Continue from the last completed play.</p>
              <button
                className={styles.primary}
                onClick={() => this.start(resume)}
              >
                Resume game
              </button>
            </>
          ) : (
            <p>The game stopped before a down could be saved.</p>
          )}
          <button onClick={() => this.start()}>New game</button>
          <Link href="/fun">Back to Fun</Link>
        </section>
      </div>
    );
  }
}

export default function ParksideFootball() {
  return <MatchBoundary />;
}

function Match({ initial, checkpoint, onFailure }: MatchProps) {
  const [game, setGame] = useState(initial);
  const [reviewGame, setReviewGame] = useState<Game | null>(null);
  const tape = useMemo(() => new LastDown(game), [game]);
  const [reviewing, setReviewing] = useState(false);
  const [slowPocket, setSlowPocket] = useState(false);
  const [autoPass, setAutoPass] = useState(false);
  const [bySet, setBySet] = useState(false);
  const [training, setTraining] = useState(false);
  const [picking, setPicking] = useState(false);
  const picker = useRef<HTMLDialogElement>(null);
  const pro = !!game.pro;
  const level = game.level ?? 1;
  const books = pro ? proBooks : parkBooks;
  const calls = pro ? proCalls : parkCalls;
  const useSets = pro && !game.offense && bySet;
  const groups = useSets
    ? [setGroups, proGroups[1]]
    : pro
      ? proGroups
      : parkGroups;
  const sections = useSets
    ? [setNames, proTabs[1]]
    : pro
      ? proTabs
      : parkSections;
  const hotRoutes = pro ? proHot : parkHotRoutes;
  const routeName = (i: number, id: number) =>
    targetBlocked(game, i + 1)
      ? "Block"
      : pro && !id
        ? concepts[game.play].routes[i]
        : hotRoutes[id];
  const isRun = (id: number) => running(game, id);
  const team = teams[game.opponent];
  const quarterSeconds = game.quarterSeconds ?? quarterLength;
  const [, refresh] = useState(0);
  const [paused, setPaused] = useState(false);
  const { enabled } = useInteractionSounds();
  const [sound, setSound] = useState(enabled);
  const audio = useRef<AudioContext | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef({ x: 0, y: 0 });
  const held = useRef(new Set<string>());
  const dialog = useRef<HTMLDialogElement>(null);
  const defense = Boolean(game.offense);
  const live = game.phase === "live";
  const final = game.phase === "final";
  const ready = game.phase === "ready";
  const [snow, setSnow] = useState(false);
  const reduceMotion = useReducedMotion();
  const phase = game.phase;
  const huddle = ready && game.huddle;
  const setup = ready && game.kickoff === "setup";
  const air = live && game.kickoff === "air";
  const special = ready && game.special;
  const packagePlays = specialPlays(defense, fieldGoal(game));
  const fairCatch = air && !!game.puntFrom && !defense;
  const play = special
    ? defense
      ? game.returnCall
      : game.kickCall
    : setup
      ? game.lane + 1
      : defense
        ? game.coverage
        : game.play;
  const defenderName = pro
    ? positions[1][game.selected]
    : roster[0][game.selected];
  const handoff = !defense && jetExchange(game);
  const passing = canPass(game) && !defense;
  const allowSwat = defense && !!game.pass;
  const kick = game.kick;
  const cpuKicking = defense && !game.kickoff;
  const opening =
    setup &&
    game.quarter === 1 &&
    game.history.every((h) => !h.length) &&
    game.score.every((n) => !n);
  const counters =
    huddle && !special && game.bookTab === sections[game.offense].length + 1
      ? counterPlan(game)
      : null;
  const coach = special
    ? [suggestedKick(game)]
    : huddle
      ? (counters?.choices ?? recommendations(game))
      : [];
  const groupPlays = special
    ? [0, 1, 2]
    : huddle
      ? (groups[game.offense][game.bookTab - 1] ?? coach)
      : [];
  const pages = Math.ceil(groupPlays.length / 6);
  const currentPage = (game.bookPage ?? 0) < pages ? (game.bookPage ?? 0) : 0;
  const choices = groupPlays.slice(currentPage * 6, currentPage * 6 + 6);
  const reads = game.history[game.offense];
  const lastRead = reads.at(-1);
  const pastCalls = reads.map((read) => (defense ? read.attack : read.defense));
  const recentType = books[1 - game.offense][pastCalls.at(-1) ?? 0][1];
  const repeats = pastCalls.filter(
    (id) => books[1 - game.offense][id][1] === recentType,
  ).length;
  const atLine = ready && !special && !huddle && !setup;
  const hotAllowed = atLine && !defense && !isRun(play);
  const offset = Math.floor(play / 3) * 3;
  const quickCalls =
    pro && atLine ? audibles(play, defense) : [offset, offset + 1, offset + 2];
  const meter = useRef<HTMLSpanElement>(null);
  const renderer = useRef<ReturnType<typeof createField> | null>(null);

  function tone(notes: number[]) {
    const context = audio.current;
    if (!sound || !context || context.state === "closed") return;
    notes.forEach((freq, i) => {
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = freq;
      const start = context.currentTime + i * 0.095;
      gain.gain.setValueAtTime(0.035, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.15);
    });
  }

  function action(code: string) {
    try {
      handleAction(code);
    } catch (error) {
      onFailure(error);
    }
  }

  function handleAction(code: string) {
    if (picking || reviewing || training) return;
    if (code === "KeyK" && ready && pro && (opening || game.drill)) {
      setTraining(true);
      return;
    }
    if (code === "KeyP" && !live && tape.result && !paused) {
      setReviewing(true);
      return;
    }
    if (code === "Escape" && !final) {
      setPaused(!paused);
      return;
    }
    if (paused) return;
    if (pro && code === "KeyT") {
      setSlowPocket(!slowPocket);
      return;
    }
    if (
      sound &&
      window.AudioContext &&
      (!audio.current || audio.current.state === "closed")
    )
      audio.current = new AudioContext();
    const number = Number(code.slice(-1));
    if (air) {
      if (fairCatch && code === "Space") {
        signalFairCatch(game);
        refresh((n) => n + 1);
      }
      return;
    }
    if (huddle && pages > 1 && code === "KeyY") {
      game.bookPage = (currentPage + 1) % pages;
      tone([370, 440]);
    } else if (pro && huddle && !special && !defense && code === "KeyG") {
      game.bookPage = 0;
      game.bookTab = 1;
      setBySet(!bySet);
      tone([320, 480]);
    } else if (pro && atLine && defense && code === "KeyH") {
      adjust(game, "shell");
      tone([315, 420]);
    } else if (atLine && defense && code === "KeyR") {
      switchPlayer(game);
      tone([375]);
    } else if (pro && hotAllowed && code === "KeyE") {
      setAutoPass(!autoPass);
      tone(autoPass ? [490, 370] : [370, 490]);
    } else if (atLine && pro && !defense && code === "KeyV") {
      toggleMotion(game);
      tone([370, 490]);
    } else if (atLine && (code === "KeyC" || (defense && code === "KeyV"))) {
      adjust(
        game,
        !defense ? "protection" : code === "KeyC" ? "cushion" : "front",
      );
      tone([315, 420]);
    } else if (
      hotAllowed &&
      hotKeys.slice(0, game.hot.length).includes(code.slice(3))
    ) {
      const receiver = hotKeys.indexOf(code.slice(3)) + 1;
      if (targetBlocked(game, receiver)) return;
      cycleRoute(game, receiver);
      tone([320, 520]);
    } else if (handoff) return;
    else if (live && kick) {
      if (code === "Space" && !cpuKicking) {
        lockKick(game);
        tone([440, 550]);
      }
    } else if (ready && !setup && !defense && code === "KeyK") {
      if (game.conversion) kickExtraPoint(game);
      else kickBook(game, !special);
      tone([370]);
    } else if (special && !defense && code === "KeyQ") {
      kickBook(game, false);
      tone([300, 350]);
    } else if (huddle && (number || code === "Space")) {
      const id = number ? choices[number - 1] : coach[0];
      if (id == null) return;
      choose(game, id);
      tone([330, 495]);
    } else if (ready && !setup && !huddle && code === "KeyQ") {
      game.huddle = true;
      tone([300, 350]);
    } else if (
      ready &&
      defense &&
      !special &&
      !setup &&
      !huddle &&
      code === "KeyF" &&
      !pro &&
      directionalCoverage(play)
    ) {
      flipCoverage(game);
      tone([300]);
    } else if (
      ready &&
      !defense &&
      !setup &&
      !huddle &&
      code === "KeyF" &&
      (special ? play === 2 : pro || reversible(play))
    ) {
      game.flipped = !game.flipped;
      if (pro && !special) formation(game);
      tone([300]);
    } else if (final && code === "Space")
      setGame(
        newMatch(
          (game.opponent + 1) % teams.length,
          quarterSeconds,
          pro,
          level,
        ),
      );
    else if (ready && code === "Space") {
      snap(game);
      if (pro && hotAllowed && autoPass) toggleRead(game);
      tone([235, 470]);
    } else if (ready && number && number <= 3) {
      choose(game, quickCalls[number - 1]);
      tone([335 + number * 60]);
    } else if (game.phase === "dead" && code === "Space") {
      nextDown(game);
    } else if (live) {
      if (pro && passing && code === "KeyJ") {
        scramble(game);
        tone([440, 320]);
      } else if (
        code === "KeyJ" &&
        !game.spin &&
        !game.pass &&
        !defense &&
        !passing
      ) {
        spin(game);
        tone([560, 350]);
      } else if (code === "Space" && !game.boost) {
        burst(game);
        tone([194, 388, 582]);
      } else if (pro && code === "KeyE" && defense) {
        shed(game);
      } else if (pro && code === "KeyE" && passing) {
        toggleRead(game);
      } else if (defense && (number === 1 || code === "KeyR")) {
        switchPlayer(game);
        tone([515]);
      } else if (passing && eligible(game).includes(number)) {
        throwPass(
          game,
          number,
          pro &&
            (held.current.has("ShiftLeft") || held.current.has("ShiftRight")),
        );
        tone([380, 570]);
      }
    }
    refresh((n) => n + 1);
  }
  const handlers = useRef({ action, tone });
  useEffect(() => {
    handlers.current = { action, tone };
  });

  useEffect(() => {
    const keys = held.current;

    function keydown(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
      if (
        paused ||
        training ||
        picking ||
        reviewing ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (
        game.huddle &&
        !game.special &&
        (e.code === "ArrowLeft" || e.code === "ArrowRight")
      ) {
        e.preventDefault();
        const count =
          (game.pro ? proTabs : parkSections)[game.offense].length + 2;
        game.bookPage = 0;
        game.bookTab =
          (game.bookTab + (e.code === "ArrowRight" ? 1 : count - 1)) % count;
        refresh((n) => n + 1);
        return;
      }
      if (
        e.code === "Space" &&
        e.target instanceof HTMLElement &&
        e.target.closest("button,a")
      )
        return;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        keys.add(e.code);
        return;
      }
      if (game.phase === "final" && directionKeys.includes(e.code)) return;
      if (directionKeys.includes(e.code)) {
        keys.add(e.code);
        e.preventDefault();
        return;
      }
      if (
        [
          "Numpad1",
          "Numpad2",
          "Numpad3",
          "Numpad4",
          "Numpad5",
          "Numpad6",
          "Digit1",
          "Digit2",
          "Digit3",
          "Digit4",
          "Digit5",
          "Digit6",
          "Space",
          "Escape",
          "KeyP",
          "KeyH",
          "KeyR",
          "KeyC",
          "KeyV",
          "KeyK",
          "KeyT",
          "KeyG",
          "KeyY",
          "KeyE",
          "KeyB",
          "KeyN",
          "KeyM",
          "KeyZ",
          "KeyX",
          "KeyQ",
          "KeyF",
          "KeyJ",
        ].includes(e.code)
      ) {
        e.preventDefault();
        if (!e.repeat)
          handlers.current.action(e.code.replace("Numpad", "Digit"));
      }
    }
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    function blur() {
      keys.clear();
      if (game.phase === "live") setPaused(true);
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    if (picking) picker.current?.showModal();
    if (paused && dialog.current) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      keys.clear();
      stick.current = { x: 0, y: 0 };
    };
  }, [game, paused, picking, reviewing, training]);

  useEffect(() => {
    if (phase !== "dead" || paused || reviewing) return;
    const timer = window.setTimeout(() => {
      try {
        nextDown(game);
        refresh((n) => n + 1);
      } catch (error) {
        onFailure(error);
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [phase, game, paused, reviewing, onFailure]);
  useEffect(
    () => () => {
      // Fast Refresh can run cleanup while preserving the match and refs.
      const context = audio.current;
      audio.current = null;
      if (context && context.state !== "closed") void context.close();
    },
    [],
  );
  useEffect(() => {
    const field = (renderer.current = createField(
      canvas.current!,
      snow,
      reduceMotion,
    ));
    const resize = (force = false) => {
      try {
        field.resize(force);
        field.draw(game);
      } catch (error) {
        onFailure(error);
      }
    };
    const surface = canvas.current!;
    const restore = () => resize(true);
    const observer = new ResizeObserver(() => resize());
    observer.observe(surface);
    surface.addEventListener("contextrestored", restore);
    resize();
    return () => {
      observer.disconnect();
      surface.removeEventListener("contextrestored", restore);
    };
  }, [game, snow, reduceMotion, onFailure]);

  useEffect(() => {
    if (live) tape.begin();
  }, [game, live, tape]);

  useEffect(() => {
    const field = renderer.current!;
    field.draw(game);
    let frame: number,
      last = performance.now();
    const pressed = (a: string, b: string) =>
      Number(held.current.has(a) || held.current.has(b));
    // Only re-render the controls when a passing window opens or closes.
    const openReceivers = () =>
      !game.offense && canPass(game)
        ? eligible(game).reduce((mask, i) => {
            const state = throwWindow(game, i);
            return (
              mask |
              ((state === "Open" ? 1 : state === "Lob" ? 2 : 0) << (2 * i))
            );
          }, 0)
        : 0;
    let open = openReceivers();
    function loop(now: number) {
      try {
        update(now);
      } catch (error) {
        onFailure(error);
      }
    }
    function update(now: number) {
      let dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      if (game.phase === "ready") {
        if (game.motionTarget == null || game.huddle) return;
        shiftSlot(game, reduceMotion ? 5 : dt);
        field.draw(game);
        if (game.motionTarget != null) frame = requestAnimationFrame(loop);
        else refresh((n) => n + 1);
        return;
      }
      if (game.pro && slowPocket && !game.offense && canPass(game)) dt *= 0.65;
      const input = {
        x:
          stick.current.x ||
          pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft"),
        y:
          stick.current.y ||
          pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
      };
      const stage = game.kick?.stage;
      const readyToSwat = swatReady(game),
        swatting = swatActive(game),
        diving = game.dive > 0;
      const beforeKickoff = game.kickoff;
      const clock = Math.ceil(game.clock),
        pass = canPass(game),
        boost = Math.ceil(game.boost),
        blocked = targetBlocked(game, 5),
        runner = game.runner;
      const recorded = dt;
      while (dt > 0) {
        const step = Math.min(dt, 1 / 90);
        tick(game, input, step);
        dt -= step;
      }
      tape.record(recorded);
      if (game.phase !== "live") {
        if (!game.drill) checkpoint(saveDown(game));
        handlers.current.tone(
          game.message.includes("touchdown") ||
            game.message.includes(" TD ") ||
            game.message.includes("field goal")
            ? [392, 523, 659, 784, 1047]
            : [600, 450],
        );
        refresh((n) => n + 1);
        return;
      }
      if (beforeKickoff !== game.kickoff || game.runner !== runner)
        handlers.current.tone([660, 880]);
      const previousOpen = open;
      open = openReceivers();
      if (
        readyToSwat !== swatReady(game) ||
        swatting !== swatActive(game) ||
        diving !== Boolean(game.dive) ||
        open !== previousOpen ||
        blocked !== targetBlocked(game, 5) ||
        beforeKickoff !== game.kickoff ||
        stage !== game.kick?.stage ||
        clock !== Math.ceil(game.clock) ||
        pass !== canPass(game) ||
        runner !== game.runner ||
        boost !== Math.ceil(game.boost)
      )
        refresh((n) => n + 1);
      if (meter.current && game.kick) {
        const k = game.kick;
        meter.current.style.transform =
          "translateX(" +
          (k.stage === "aim" ? (1 + k.aim) * 50 : k.power * 100) +
          "%)";
      }
      field.draw(game);
      frame = requestAnimationFrame(loop);
    }
    if (!live) stick.current = { x: 0, y: 0 };
    if (
      (live || (ready && !huddle && game.motionTarget != null)) &&
      !paused &&
      !reviewing &&
      !training
    )
      frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [
    game,
    tape,
    checkpoint,
    onFailure,
    paused,
    live,
    play,
    ready,
    huddle,
    special,
    game.flipped,
    game.motionTarget,
    reviewing,
    training,
    game.coverageSide,
    game.selected,
    game.cushion,
    game.front,
    game.shell,
    game.protection,
    slowPocket,
    game.hot,
    snow,
    reduceMotion,
  ]);

  function steer(event: PointerEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (!el.hasPointerCapture(event.pointerId)) return;
    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.x - rect.width / 2,
      y = rect.y + rect.height / 2 - event.clientY;
    const len = Math.hypot(x, y);
    stick.current = len < 6 ? { x: 0, y: 0 } : { x: x / len, y: y / len };
    el.style.setProperty("--dx", stick.current.x * (25 / 0.56) + "%");
    el.style.setProperty("--dy", -stick.current.y * (25 / 0.56) + "%");
  }
  const control = (code: string) => () => action(code);
  function primaryLabel() {
    if (setup) return defense ? "Kick off" : "Receive";
    if (huddle)
      return game.conversion && !defense ? "Go for two" : "★ Coach’s pick";
    if (fairCatch) return game.fairCatch ? "Called" : "Fair catch";
    if (air) return game.puntFrom ? "Punt" : "Kickoff";
    if (kick) {
      if (cpuKicking || kick.stage === "flight") return "Kick";
      return kick.stage === "aim" ? "Aim" : "Power";
    }
    if (final) return "Next opponent";
    if (ready) return defense ? "Ready" : "Snap";
    if (!live) return "Next play";
    if (handoff) return "Handoff";
    if (allowSwat && swatActive(game)) return "Swatting";
    if (game.boost > 0) return Math.ceil(game.boost) + "s";
    if (allowSwat) return "Swat";
    return defense ? "Dive" : "Turbo";
  }

  function hint() {
    if (final)
      return tape.result
        ? "Review your calls above · P replays the final down"
        : "Review your calls or choose a rematch";
    if (game.conversion && !live)
      return defense
        ? "The offense is going for two. Stop them at the goal line."
        : "Press K to kick for one, or run a play from the two-yard line.";
    if (phase === "dead" && game.drill)
      return "P to replay · Space to run the drill again";
    if (phase === "dead")
      return defense ? team.name + " have the ball." : "Comets have the ball.";
    if (opening && pro)
      return (
        team.name +
        " · " +
        levels[level].label +
        ` CPU · 100 yards · ${books[0].length} offensive plays · ${books[1].length} defensive calls`
      );
    if (opening)
      return (
        team.name + " · " + team.style + " · Pick a return lane and receive."
      );
    if (setup)
      return defense
        ? "Pick a lane to kick into, then set your power."
        : "You’re the blue Comets. Pick a return lane, then receive the kick.";
    if (special) {
      if (huddle)
        return defense
          ? "Read the formation. Choose pressure or play safe against a fake."
          : "Choose a kick or fake. Press Q to go back to the offense.";
      if (defense) return packagePlays[play][2] + ". Stay ready for a fake.";
      if (play === 0) return "Snap, then press Space to lock aim and power.";
      if (play === 1) return "Sell the kick, then throw a slant with 1 or 2.";
    }
    if (huddle && pages > 1)
      return "← → to browse · Y for more plays · 1–6 to choose";
    if (huddle && game.drill)
      return (
        "Practice · K to change drill · " +
        (tape.result ? "P to replay · " : "") +
        "Esc for options"
      );
    if (huddle && pro)
      return defense
        ? "Choose a defense · Use ← → to browse · 1–6 to call a play"
        : "Use ← → to browse · 1–6 to call a play · G changes grouping";
    if (huddle)
      return defense
        ? "Choose a coverage or pressure call. You can change it before the snap."
        : "Pick a play. Change it at the line or press Q for the playbook.";
    if (fairCatch)
      return game.fairCatch
        ? "Fair catch called. First down at the catch."
        : "Return automatically or call a fair catch before the ball arrives.";
    if (air)
      return defense
        ? "Chase the returner after the catch."
        : "Your returner catches automatically. Steer with WASD or arrows.";
    if (game.pickReturn)
      return defense
        ? "Intercepted! Chase down the returner."
        : "Interception! Run it back toward the far end zone.";
    if (game.kickoff === "return")
      return defense
        ? "Switch to the nearest defender and dive to tackle."
        : "Run upfield. Spin just before contact to dodge a tackle.";
    if (kick) {
      if (game.kickoff) return "Stop near the right edge for a deep kickoff.";
      if (fieldGoal(game))
        return defense
          ? team.name + " are trying for three."
          : "Aim between the uprights for three points.";
      return defense
        ? team.name + " are punting."
        : "Send the ball deep to pin the " + team.name + " back.";
    }
    if (ready && pro && !special) {
      if (defense)
        return "Click a defender or press R · C sets coverage depth · V shifts the line · H disguises coverage";
      return (
        <button className={styles.flip} onClick={control("KeyF")}>
          {crowdedFront(game) ? "Six up front · " : null}
          {game.motionTarget != null
            ? "Watch who follows the slot"
            : concepts[play].set}{" "}
          · {game.flipped ? "Left" : "Right"} · F to flip ·{" "}
          {isRun(play)
            ? "Follow the blocks"
            : "Tap a number on the field to change its route"}
        </button>
      );
    }
    if (ready && special && play === 2)
      return "Keep the ball and sprint outside. F flips the direction.";
    if (ready) {
      if (defense && directionalCoverage(play))
        return (
          <button className={styles.flip} onClick={control("KeyF")}>
            ⇄ {play === 9 ? "Double" : play === 12 ? "Cloud" : "Blitz"}{" "}
            {game.coverageSide < 0 ? "left" : "right"} · Flip (F)
          </button>
        );
      if (defense) {
        if (game.front === 1)
          return "Pinch closes inside gaps. Watch for sweeps.";
        if (game.front === 2)
          return "Wide edges force runs inside. Protect the middle.";
        if (game.cushion === 1)
          return "Press challenges quick throws. Watch for a deep release.";
        if (game.cushion === 2)
          return "Off coverage gives up the flat to protect the deep ball.";
        if (play === 13)
          return "Corners trade crossing receivers. Cover the middle.";
        if (play === 14)
          return "Rushers cross inside. Cover a quick throw or sweep.";
        return "R selects your defender. C changes corner depth. V shifts the front.";
      }
      if (reversible(play))
        return (
          <button className={styles.flip} onClick={control("KeyF")}>
            ⇄ Flip play (F) · {game.flipped ? "Left" : "Right"}
          </button>
        );
      if (play === 5)
        return "Snap and follow your blockers. Use turbo to turn the corner.";
      return "Tap a receiver to adjust their route. Snap, then pass with 1 or 2.";
    }
    if (handoff) return "Take control after the handoff, then turn upfield.";
    if (game.special && defense && !allowSwat)
      return "Fake! Switch with 1 or dive with Space.";
    if (allowSwat) {
      if (swatActive(game)) return "Playing the ball!";
      if (game.boost) return "Stay with the receiver.";
      return swatReady(game) ? "Swat now!" : "Swat when the ring turns green.";
    }
    if (pro && defense && canPass(game))
      return (
        (game.checked ? "QB changed the play · " : "") +
        "E to shed a block · R switches defenders · Space dives"
      );
    if (pro && passing && game.scanning)
      return "Reading coverage · E cancels · Pick a number to throw immediately";
    if (pro && passing)
      return (
        "1–5 or click · Shift for gold lobs · E scans · J to run · T " +
        (slowPocket ? "normal speed" : "slow pocket")
      );
    if (defense) return "Steer or let your defender pursue. Dive to tackle.";
    if (passing)
      return "Green means open. Tap a marker or press 1 or 2 to throw.";
    if (game.pass)
      return "The gold target marks the catch. Steer as the ball arrives.";
    return "Run toward the yellow line. Spin just before contact.";
  }

  const result =
    game.score[0] === game.score[1]
      ? "Tie game"
      : game.score[0] > game.score[1]
        ? "Comets win!"
        : team.name + " win!";
  const reset = () => {
    checkpoint(null);
    setPaused(false);
    if (reviewGame) {
      setGame(reviewGame);
      setReviewGame(null);
      return;
    }
    setGame(newMatch(game.opponent, quarterSeconds, pro, level));
  };
  return (
    <div
      className={styles.game}
      data-huddle={huddle || final || undefined}
      data-mode={pro ? "pro" : "park"}
      data-dev={process.env.NODE_ENV === "development" || undefined}
      data-ui-sound="off"
      onClick={(e) => {
        if (
          e.detail > 0 &&
          e.target instanceof Element &&
          !e.target.closest("dialog")
        )
          e.target.closest("button")?.blur();
      }}
    >
      <header className={styles.top}>
        <Link href="/fun">
          <svg viewBox="0 0 24 24">
            <path d="M11 5L4 12L11 19M4 12H21" />
          </svg>
          Fun
        </Link>
        <h1>
          <svg viewBox="0 0 38 26" aria-hidden="true">
            <g transform="rotate(-28 19 13)">
              <ellipse
                cx="19"
                cy="13"
                rx="17"
                ry="9"
                fill="#dc672c"
                stroke="#fff3d8"
              />
              <path
                d="M10 6V20M28 6V20M13 13H25M16 11V15M19 11V15M22 11V15"
                stroke="#fff3d8"
              />
            </g>
          </svg>
          <span>
            Parkside <em>Football</em>
          </span>
        </h1>
        <div>
          {!live && !!tape.result && (
            <button
              className={styles.reviewButton}
              onClick={control("KeyP")}
              title="Replay last down (P)"
              aria-label="Replay last down"
            >
              <svg viewBox="0 0 24 24">
                <path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7M11 9l5 3-5 3Z" />
              </svg>
              <span>
                Replay <kbd>P</kbd>
              </span>
            </button>
          )}
          <button
            aria-label={sound ? "Mute sounds" : "Enable sounds"}
            onClick={() => setSound(!sound)}
          >
            <svg viewBox="0 0 24 24">
              <path d="M3 9H7L12 5V19L7 15H3Z" />
              <path
                d={
                  sound
                    ? "M16 8Q20 12 16 16M19 5Q26 12 19 19"
                    : "M16 9L22 15M16 15L22 9"
                }
              />
            </svg>
          </button>
          <button
            title="Controls and stats (Esc)"
            aria-label="Pause and view controls"
            disabled={final}
            onClick={control("Escape")}
          >
            <svg viewBox="0 0 24 24">
              <path d="M8 5V19M16 5V19" strokeWidth="4" />
            </svg>
          </button>
        </div>
      </header>
      <Stadium
        game={game}
        paused={paused || reviewing || training}
        play={play}
        ready={ready}
      />
      <section className={styles.view} aria-label="Parkside Field">
        <canvas
          ref={canvas}
          onPointerDown={(e) => {
            if (!passing && !hotAllowed && !(defense && atLine)) return;
            const box = e.currentTarget.getBoundingClientRect();
            const i = renderer.current?.target(
              e.clientX - box.left,
              e.clientY - box.top,
            );
            if (defense && atLine && i != null) {
              game.selected = i;
              refresh((n) => n + 1);
              tone([375]);
            } else if (i)
              action(hotAllowed ? "Key" + hotKeys[i - 1] : "Digit" + i);
          }}
          aria-label={
            (pro ? "Eleven-on-eleven" : "Five-on-five") +
            " football. You control the blue Comets. Attack toward the top of the field."
          }
        />

        {ready && !huddle && (
          <button
            className={styles.weather}
            onClick={() => setSnow(!snow)}
            aria-label={snow ? "Switch to grass" : "Switch to snow"}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              {snow ? (
                [0, 60, 120].map((degrees) => (
                  <path
                    key={degrees}
                    transform={"rotate(" + degrees + " 12 12)"}
                    d="M12 2V22M9 4L12 7L15 4M9 20L12 17L15 20"
                  />
                ))
              ) : (
                <>
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4" />
                </>
              )}
            </svg>
            {snow ? "Snow" : "Grass"}
          </button>
        )}
        {atLine && !defense && pro && (
          <button
            className={styles.trainingButton}
            aria-pressed={!!game.crossed}
            onClick={control("KeyV")}
          >
            <kbd>V</kbd> {game.crossed ? "Return slot" : "Slot motion"}
          </button>
        )}
        {pro && hotAllowed && (
          <button
            className={styles.autoPass}
            aria-pressed={autoPass}
            title="Start each pass play with the quarterback reading coverage. Throw manually at any time."
            onClick={control("KeyE")}
          >
            <kbd>E</kbd> Auto pass {autoPass ? "on" : "off"}
          </button>
        )}
        {atLine && (
          <div
            className={styles.hotRoutes}
            role="group"
            aria-label="Pre-snap adjustments"
          >
            {defense ? (
              <>
                <button
                  onClick={control("KeyR")}
                  aria-label={"Choose defender, " + defenderName}
                >
                  <kbd>R</kbd> {defenderName} ↻
                </button>
                <button
                  onClick={control("KeyC")}
                  data-changed={!!game.cushion || undefined}
                >
                  <kbd>C</kbd> DB · {adjustments.cushion[game.cushion ?? 0]}
                </button>
                <button
                  onClick={control("KeyV")}
                  data-changed={!!game.front || undefined}
                >
                  <kbd>V</kbd> Front · {adjustments.front[game.front ?? 0]}
                </button>
                {pro && (
                  <button
                    onClick={control("KeyH")}
                    data-changed={!!game.shell || undefined}
                  >
                    <kbd>H</kbd> Shell · {adjustments.shell[game.shell ?? 0]}
                  </button>
                )}
              </>
            ) : (
              <button
                onClick={control("KeyC")}
                data-changed={!!game.protection || undefined}
              >
                <kbd>C</kbd> Block ·{" "}
                {game.protection === 3
                  ? "Max"
                  : adjustments.protection[game.protection ?? 0]}
              </button>
            )}
            {hotAllowed &&
              game.hot.map((id, i) => (
                <button
                  key={i}
                  aria-label={
                    "Receiver " + (i + 1) + " route, " + routeName(i, id)
                  }
                  data-changed={id !== 0 || undefined}
                  disabled={targetBlocked(game, i + 1)}
                  onClick={control("Key" + hotKeys[i])}
                >
                  <kbd>{hotKeys[i]}</kbd>
                  {i + 1} · {routeName(i, id)}
                </button>
              ))}
          </div>
        )}
        {opening && (
          <>
            {pro && (
              <button
                className={styles.trainingButton}
                aria-haspopup="dialog"
                onClick={control("KeyK")}
              >
                <kbd>K</kbd> Practice
              </button>
            )}
            <div
              className={styles.modeSelect}
              role="group"
              aria-label="Team size"
            >
              {["Park", "Pro"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={pro === !!i}
                  onClick={() => {
                    if (pro === !!i) return;
                    const match = newMatch(
                      game.opponent,
                      quarterSeconds,
                      !!i,
                      level,
                    );
                    match.lane = game.lane;
                    setGame(match);
                    tone([392, 523]);
                  }}
                >
                  <span>{label}</span> {i ? "11v11" : "5v5"}
                </button>
              ))}
            </div>
            <div className={styles.setupActions}>
              <select
                aria-label="Match length"
                value={quarterSeconds}
                onChange={(event) => {
                  const length = matchLengths.find(
                    (m) => m.seconds === Number(event.target.value),
                  );
                  if (!length) return;
                  const match = newMatch(
                    game.opponent,
                    length.seconds,
                    pro,
                    level,
                  );
                  match.lane = game.lane;
                  setGame(match);
                  event.currentTarget.blur();
                }}
              >
                {matchLengths.map((mode) => (
                  <option key={mode.seconds} value={mode.seconds}>
                    {mode.label}
                  </option>
                ))}
              </select>
              <button
                className={styles.rivalButton}
                onClick={() => setPicking(true)}
                aria-haspopup="dialog"
              >
                <Logo rival={game.opponent} />
                <span>Opponent · </span>
                {team.name} ▾
              </button>
            </div>
          </>
        )}
        {huddle && (
          <div className={styles.book}>
            <div className={styles.bookTitle}>
              <h2>
                {special
                  ? (fieldGoal(game) ? "Field goal" : "Punt") +
                    (defense ? " defense" : " team")
                  : counters
                    ? "Counters vs " + calls[1 - game.offense][counters.against]
                    : game.conversion
                      ? defense
                        ? "Defend two"
                        : "Two-point try"
                      : (defense ? "Defensive" : "Offensive") + " playbook"}
              </h2>
              {pages > 1 ? (
                <button
                  className={styles.nextSheet}
                  onClick={control("KeyY")}
                  aria-label={`More plays, page ${currentPage + 1} of ${pages}`}
                >
                  <kbd>Y</kbd> More plays · {currentPage + 1}/{pages} →
                </button>
              ) : (
                <span>
                  {game.drill
                    ? "vs " +
                      (game.drill.opposingCall < 0
                        ? "Mixed calls"
                        : calls[1 - game.offense][game.drill.opposingCall])
                    : team.name + " · " + team.style}
                </span>
              )}
            </div>
            {!special && (
              <div className={styles.categories} aria-label="Play groups">
                {["Coach", ...sections[game.offense], "Counters"].map(
                  (name, i) => (
                    <button
                      key={name}
                      aria-pressed={game.bookTab === i}
                      onClick={() => {
                        game.bookPage = 0;
                        game.bookTab = i;
                        refresh((n) => n + 1);
                      }}
                    >
                      {name}
                    </button>
                  ),
                )}
              </div>
            )}
            <div className={styles.plays} data-count={choices.length}>
              {choices.map((id, i) => {
                const [name, kind, description] = special
                  ? packagePlays[id]
                  : books[game.offense][id];
                return (
                  <button
                    key={id}
                    className={styles.scheme}
                    onClick={control("Digit" + (i + 1))}
                    data-pick={id === coach[0] || undefined}
                  >
                    <div className={styles.playTitle}>
                      <kbd>{i + 1}</kbd>
                      {String(name)}
                      {id === coach[0] && <b aria-label="Coach’s pick">★</b>}
                    </div>
                    <div className={styles.tactics}>
                      {pro ? (
                        special ? (
                          <KickArt
                            index={id}
                            defense={defense}
                            setup={false}
                            goalKick={fieldGoal(game)}
                          />
                        ) : (
                          <FullArt index={id} defense={defense} />
                        )
                      ) : (
                        <PlayArt
                          index={id}
                          defense={defense}
                          special={special}
                          goalKick={fieldGoal(game)}
                        />
                      )}
                      <span
                        data-run={
                          (!special && !defense && isRun(id)) ||
                          kind === "Run" ||
                          undefined
                        }
                        data-counter={
                          counters?.answers.includes(id) || undefined
                        }
                      >
                        {counters?.answers.includes(id)
                          ? "Matchup"
                          : counters
                            ? "Situation"
                            : String(kind)}
                      </span>
                    </div>
                    <small>
                      {pro && !special && !defense
                        ? concepts[id].set + " · "
                        : ""}
                      {String(description)}
                    </small>
                  </button>
                );
              })}
            </div>
            <div className={styles.report}>
              {special ? (
                defense ? (
                  team.name + " show a kick. Watch for a fake."
                ) : (
                  "Both fakes start in the same formation as the kick."
                )
              ) : counters ? (
                <>
                  {team.name} ·{" "}
                  {game.drill?.opposingCall >= 0
                    ? "Practice"
                    : lastRead
                      ? "Last call"
                      : "Favorite"}{" "}
                  · <strong>{calls[1 - game.offense][counters.against]}</strong>{" "}
                  ·{" "}
                  {counters.answers.length
                    ? "Matchups first, then down and distance."
                    : "Play the down and distance."}
                </>
              ) : game.drill?.opposingCall >= 0 ? (
                <>
                  Facing{" "}
                  <strong>
                    {calls[1 - game.offense][game.drill.opposingCall]}
                  </strong>{" "}
                  ·{" "}
                  {String(books[1 - game.offense][game.drill.opposingCall][2])}{" "}
                  · Try {calls[game.offense][coach[0]]}
                </>
              ) : lastRead ? (
                <>
                  Last call · {team.name}{" "}
                  <strong>
                    {
                      calls[1 - game.offense][
                        defense ? lastRead.attack : lastRead.defense
                      ]
                    }
                  </strong>
                  {repeats >= 2 &&
                    " · " +
                      recentType +
                      " on " +
                      repeats +
                      " of " +
                      reads.length}
                </>
              ) : (
                team.scout
              )}
            </div>
          </div>
        )}
        {kick && kick.stage !== "flight" && (
          <div className={styles.kicking}>
            <strong>
              {game.kickoff
                ? "Kickoff"
                : game.conversion
                  ? "Extra point"
                  : fieldGoal(game)
                    ? "Field goal"
                    : "Punt"}{" "}
              · {kick.stage === "aim" ? "Aim" : "Power"}
            </strong>
            <div className={kick.stage === "aim" ? styles.aim : styles.power}>
              <span ref={meter} />
            </div>
          </div>
        )}
        <div aria-live="polite" className={styles.announcement}>
          {game.message && !final && <strong>{game.message}</strong>}
        </div>
        {final && (
          <Postgame
            game={game}
            title={result}
            practice={(drill, call) => {
              setReviewGame(game);
              const session = practice(game, drill);
              choose(session, call);
              setGame(session);
            }}
          />
        )}
      </section>
      <div className={styles.deck}>
        <div
          className={styles.row}
          data-passing={(pro && passing) || undefined}
        >
          {ready &&
            !huddle &&
            (setup
              ? returnLanes
              : special
                ? packagePlays.map(([name]) => name)
                : quickCalls.map((id) => calls[game.offense][id])
            ).map((name, i) => (
              <button
                key={name}
                aria-pressed={play === quickCalls[i]}
                className={styles.call}
                data-play=""
                data-flipped={
                  (play === quickCalls[i] &&
                    !setup &&
                    (defense
                      ? !special &&
                        !pro &&
                        directionalCoverage(play) &&
                        game.coverageSide < 0
                      : (!special || play === 2) && game.flipped)) ||
                  undefined
                }
                onClick={control("Digit" + (i + 1))}
              >
                {pro ? (
                  setup || special ? (
                    <KickArt
                      index={i}
                      defense={defense}
                      setup={setup}
                      goalKick={fieldGoal(game)}
                    />
                  ) : (
                    <FullArt index={quickCalls[i]} defense={defense} />
                  )
                ) : (
                  <PlayArt
                    compact
                    special={special}
                    goalKick={fieldGoal(game)}
                    teams={setup}
                    defense={defense}
                    index={i + offset}
                  />
                )}
                <span>
                  <kbd>{i + 1}</kbd>
                  {name}
                </span>
              </button>
            ))}
          {final && (
            <button className={styles.sortBook} onClick={reset}>
              Rematch
            </button>
          )}
          {pro && huddle && !special && !defense && (
            <button className={styles.sortBook} onClick={control("KeyG")}>
              <kbd>G</kbd>
              {bySet ? "By concept" : "By formation"}
            </button>
          )}
          {ready && !setup && (!huddle || !defense || game.drill) && (
            <div className={styles.extra}>
              {(!huddle || special) && (
                <button onClick={control("KeyQ")}>
                  <kbd>Q</kbd>
                  Plays
                </button>
              )}
              {game.drill ? (
                <button onClick={control("KeyK")}>
                  <kbd>K</kbd> Drill
                </button>
              ) : (
                !defense &&
                !special && (
                  <button onClick={control("KeyK")}>
                    <kbd>K</kbd>
                    {game.conversion
                      ? "Kick +1"
                      : fieldGoal(game)
                        ? "FG / Fake"
                        : "Punt / Fake"}
                  </button>
                )
              )}
            </div>
          )}
          {live && kick && (
            <strong>
              {cpuKicking
                ? team.name + " kicking"
                : kick.stage === "flight"
                  ? "Kick away!"
                  : kick.stage === "aim"
                    ? "Stop the needle in the center"
                    : "Stop near the right edge"}
            </strong>
          )}
          {live && !kick && (
            <>
              <div
                className={styles.stick}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  steer(e);
                }}
                onPointerMove={steer}
                onLostPointerCapture={(e) => {
                  stick.current = { x: 0, y: 0 };
                  e.currentTarget.removeAttribute("style");
                }}
              >
                <span />
              </div>
              <span className={styles.move}>Move with WASD or arrows</span>
              {air ? (
                <strong>
                  {defense
                    ? "Cover the kick"
                    : game.fairCatch
                      ? "Fair catch"
                      : game.puntFrom
                        ? "Punt return"
                        : "Watch the ball"}
                </strong>
              ) : defense ? (
                <button
                  className={styles.call}
                  disabled={game.dive > 0 || swatActive(game)}
                  onClick={control("Digit1")}
                >
                  {!pro && <Portrait index={game.selected} />} <kbd>R</kbd>{" "}
                  Switch
                </button>
              ) : passing ? (
                eligible(game).map((i) => {
                  const state = throwWindow(game, i);
                  const open = state === "Open";
                  return (
                    <button
                      className={styles.call}
                      key={i}
                      data-open={open}
                      data-lob={state === "Lob" || undefined}
                      disabled={targetBlocked(game, i)}
                      onClick={control("Digit" + i)}
                    >
                      {pro ? (
                        <>
                          <b>
                            {i} · {positions[0][i]}
                          </b>
                          <span>{state}</span>
                        </>
                      ) : (
                        <>
                          <Portrait index={i} />
                          <b>
                            {i} · {roster[0][i]}
                            <span>{open ? "Open" : "Covered"}</span>
                          </b>
                        </>
                      )}
                    </button>
                  );
                })
              ) : handoff ? (
                <strong>{calls[0][game.play]}</strong>
              ) : game.pass ? (
                <strong>In the air…</strong>
              ) : (
                <button
                  className={styles.call}
                  onClick={control("KeyJ")}
                  disabled={!!game.spin}
                >
                  <kbd>J</kbd>
                  {game.spin ? "Spin used" : "Spin"}
                </button>
              )}
            </>
          )}
          {pro && live && canPass(game) && (
            <button
              className={styles.assist}
              disabled={defense && !!game.boost}
              aria-pressed={defense ? undefined : !!game.scanning}
              onClick={control("KeyE")}
            >
              <kbd>E</kbd>{" "}
              {defense ? "Shed" : game.scanning ? "Scanning" : "Auto pass"}
            </button>
          )}
          <button
            className={styles.primary}
            data-swat={swatReady(game) || undefined}
            disabled={
              live &&
              (handoff ||
                (air && (!fairCatch || game.fairCatch)) ||
                game.boost > 0 ||
                (!!kick && (cpuKicking || kick.stage === "flight")))
            }
            onClick={control("Space")}
          >
            {primaryLabel()} <kbd>Space</kbd>
          </button>
        </div>
        <div className={styles.tips}>{hint()}</div>
      </div>
      {training && (
        <Practice
          initial={game.drill}
          close={() => setTraining(false)}
          start={(choice) => {
            setGame(practice(game, choice));
            setTraining(false);
          }}
        />
      )}
      {reviewing && (
        <Replay
          tape={tape}
          snow={snow}
          reduceMotion={reduceMotion}
          close={() => setReviewing(false)}
        />
      )}
      {picking && (
        <dialog
          className={styles.picker}
          ref={picker}
          aria-label="Choose opponent"
          onCancel={() => setPicking(false)}
        >
          <div>
            <h2>Choose opponent</h2>
            <button onClick={() => setPicking(false)} aria-label="Close">
              ×
            </button>
          </div>
          {pro && (
            <section className={styles.level}>
              <div role="group" aria-label="CPU skill">
                {levels.map(({ label }, i) => (
                  <button
                    key={label}
                    aria-pressed={level === i}
                    onClick={() => {
                      game.level = i;
                      refresh((n) => n + 1);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p>{levels[level].note}</p>
            </section>
          )}
          {teams.map((rival, id) => (
            <button
              key={rival.name}
              aria-pressed={game.opponent === id}
              onClick={() => {
                const match = newMatch(id, quarterSeconds, pro, level);
                match.lane = game.lane;
                setGame(match);
                setPicking(false);
              }}
            >
              <span
                style={{
                  background:
                    "linear-gradient(" + rival.kit + "," + rival.shade + ")",
                }}
              >
                <Logo rival={id} />
              </span>
              <span>
                <strong>{rival.name}</strong> · {rival.style}
                <small>{rival.scout}</small>
              </span>
            </button>
          ))}
        </dialog>
      )}
      {paused && (
        <dialog
          className={styles.pause}
          aria-label="Time out and controls"
          ref={dialog}
          onCancel={() => setPaused(false)}
        >
          <Controls game={game} />
          {pro && (
            <div className={styles.assists}>
              <label className={styles.pace}>
                <input
                  type="checkbox"
                  checked={slowPocket}
                  onChange={(e) => setSlowPocket(e.target.checked)}
                />{" "}
                Slow pocket · 65% speed <kbd>T</kbd>
              </label>
              <label className={styles.pace}>
                <input
                  type="checkbox"
                  checked={autoPass}
                  onChange={(event) => setAutoPass(event.target.checked)}
                />
                Auto pass on future snaps <kbd>E</kbd>
              </label>
            </div>
          )}
          <div className={styles.pauseActions}>
            <button className={styles.primary} onClick={() => setPaused(false)}>
              Resume <kbd>Esc</kbd>
            </button>
            <button onClick={reset}>
              {reviewGame
                ? "Back to report"
                : game.drill
                  ? "Exit practice"
                  : "Restart / change mode"}
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
