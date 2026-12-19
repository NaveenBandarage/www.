import type { Game } from "./game";

// Record one snap in memory. The recording clock is independent of the play
// clock, which resets on punts, kick returns and changes of possession.
export interface FilmFrame {
  time: number;
  state: Game;
}

export class LastDown {
  private game: Game;
  constructor(game: Game) {
    this.game = game;
  }
  frames: FilmFrame[] = [];
  result = "";
  private time = 0;
  private nextSample = 0;

  begin() {
    this.frames = [];
    this.time = this.nextSample = 0;
    this.result = "";
    this.record(0);
  }

  record(dt: number) {
    const game = this.game;
    this.time += dt;
    const finished = game.phase !== "live";
    if (!finished && this.time < this.nextSample) return;
    if (finished) this.result = game.message;
    const g = game.lastPlay ?? game;
    const state: Game = {
      ...g,
      lastPlay: undefined,
      attack: g.attack.map((p) => ({ ...p })),
      defense: g.defense.map((p) => ({ ...p })),
      contact: g.contact?.slice(),
      pickups: g.pickups?.slice(),
      pass: g.pass ? { ...g.pass } : null,
      kick: g.kick ? { ...g.kick } : null,
    };
    this.frames.push({ time: this.time, state });
    this.nextSample = (Math.floor(this.time * 30) + 1) / 30;
    // A player may leave the kick meter running indefinitely.
    if (this.frames.length > 720) this.frames.splice(0, 120);
  }
}
