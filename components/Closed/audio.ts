import { layerKey, nextCopy, type Layer, type Sound } from "./library";
import { loopBounds, readPadding } from "./loop";

// Relative gains measured against each wheel preview. Intermittent clips
// (typing, thunder, sonar) leave extra headroom for transients.
const levels: Record<Sound, number> = {
  ocean: 0.6,
  "rain-bed": 0.41,
  fire: 0.5,
  "purr-shu-clean": 0.67,
  birdcalls: 0.55,
  drone: 0.93,
  kalimba: 0.61,
  reef: 1,
  "crickets-clean": 0.63,
  bowls: 0.54,
  thunder: 0.22,
  brown: 0.51,
  chimes: 0.31,
  beat: 0.29,
  drops: 0.26,
  "deep-water": 0.48,
  waves: 0.51,
  whales: 0.63,
  bubbles: 0.72,
  sonar: 0.45,
  "dawn-chorus": 0.7,
  stream: 0.54,
  waterfall: 0.38,
  leaves: 0.57,
  frogs: 0.34,
  cicadas: 0.4,
  owl: 0.3,
  woodpecker: 0.28,
  typing: 0.22,
  office: 0.3,
  pages: 0.7,
  pen: 0.22,
  ticks: 0.31,
  printer: 0.72,
  coffee: 0.5,
  "aircon-vent": 0.25,
  "window-rain": 0.47,
  cafe: 0.47,
  train: 0.46,
};

// At 7.5% across the reference room a steady mono sound measures about
// 2.2:1 L/R. Height affects treble without changing the weight of the bass.
export function spatialPosition({ x, y }: Pick<Layer, "x" | "y">) {
  return { pan: ((x - 50) / 50) * 0.54, treble: (50 - y) * 0.04 };
}

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
  pan: StereoPannerNode;
  tone: BiquadFilterNode;
  level: number;
  started: number;
  sound: Sound;
}
interface Clip {
  request: AbortController;
  loaded: Promise<{ buffer: AudioBuffer; start: number; end: number }>;
  bytes: number;
}

// Voices have their own position, playback head and gain. They can share a
// recording, including its pending request, without duplicating decoded PCM.
export default class RoomAudio {
  private context = new AudioContext();
  // All room recordings are 24 kHz. Decode at their original rate so that
  // phones don't hold a second copy of every sample at the output rate.
  private decoder = new OfflineAudioContext(2, 1, 24000);
  private master = this.context.createGain();
  private timer = this.context.createGain();
  private voices = new Map<string, Voice>();
  private offsets = new Map<string, number>();
  private clips = new Map<Sound, Clip>();
  private rest?: ReturnType<typeof setTimeout>;
  private deadline = 0;

  constructor(private report: (sound: Sound | null) => void) {
    const limiter = this.context.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 8;
    this.master
      .connect(this.timer)
      .connect(limiter)
      .connect(this.context.destination);
    // Audio time freezes while paused or interrupted. Align the fade with
    // the original wall-clock deadline whenever the device resumes output.
    this.context.onstatechange = () => {
      if (this.context.state === "running" && this.deadline)
        this.endAt(this.deadline);
    };
    this.resume();
  }

  resume() {
    clearTimeout(this.rest);
    if (this.context.state === "running") return;
    void this.context.resume().catch(() => this.report(null));
  }

  // Schedule the fade in audio time, so a throttled background tab can still
  // become silent on time. The wall clock also stops voices on foregrounding.
  endAt(deadline: number) {
    this.deadline = deadline;
    const now = this.context.currentTime;
    const gain = this.timer.gain;
    gain.cancelScheduledValues(now);
    if (!deadline) {
      gain.setTargetAtTime(1, now + (gain.value < 0.02 ? 0.25 : 0), 0.05);
      return;
    }
    const left = Math.max(0, (deadline - Date.now()) / 1000);
    gain.setValueAtTime(Math.min(1, left / 4), now);
    if (left > 4) gain.setValueAtTime(1, now + left - 4);
    gain.linearRampToValueAtTime(0, now + left);
  }

  private clip(sound: Sound) {
    const existing = this.clips.get(sound);
    if (existing) {
      this.clips.delete(sound);
      this.clips.set(sound, existing);
      return existing;
    }
    const request = new AbortController();
    const loaded = fetch(`/closed/sounds/${sound}.mp3`, {
      signal: request.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Audio unavailable");
        return response.arrayBuffer();
      })
      .then(async (data) => {
        const padding = readPadding(data);
        const buffer = await this.decoder.decodeAudioData(data);
        return { buffer, ...loopBounds(buffer, padding) };
      });
    const clip = { request, loaded, bytes: 0 };
    this.clips.set(sound, clip);
    return clip;
  }

  private releaseUnused() {
    const active = new Set(Array.from(this.voices.values(), (v) => v.sound));
    // Keep at most 20 MiB of recent previews. Cancel unfinished downloads
    // immediately when the pointer moves away from a sound.
    let budget = 20 * 1024 * 1024;
    for (const [sound, clip] of Array.from(this.clips).reverse()) {
      if (active.has(sound)) continue;
      if (!clip.bytes || clip.bytes > budget) {
        clip.request.abort();
        this.clips.delete(sound);
      } else budget -= clip.bytes;
    }
  }

  private async load(key: string, voice: Voice, copy: number) {
    const clip = this.clip(voice.sound);
    try {
      const { buffer, start, end } = await clip.loaded;
      if (this.voices.get(key) !== voice) return;
      clip.bytes = buffer.length * buffer.numberOfChannels * 4;
      voice.source.buffer = buffer;
      voice.source.loop = true;
      voice.source.loopStart = start;
      voice.source.loopEnd = end;
      // Offset duplicate layers so they don't start phase-locked.
      const offset =
        this.offsets.get(key) ?? (end - start) * ((copy * 0.382) % 1);
      const now = this.context.currentTime;
      voice.started = now - offset;
      voice.gain.gain.setTargetAtTime(voice.level, now, 0.085);
      voice.source.start(now, start + offset);
    } catch {
      if (this.voices.get(key) !== voice) return;
      this.voices.delete(key);
      if (this.clips.get(voice.sound) === clip) this.clips.delete(voice.sound);
      this.report(voice.sound);
    }
  }

  private create(layer: Layer) {
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    gain.gain.value = 0;
    const pan = this.context.createStereoPanner();
    const tone = this.context.createBiquadFilter();
    tone.type = "highshelf";
    tone.frequency.value = 2800;
    source.connect(tone).connect(pan).connect(gain).connect(this.master);
    const voice = {
      source,
      gain,
      pan,
      tone,
      started: 0,
      level: 0,
      sound: layer.sound,
    };
    const key = layerKey(layer);
    this.voices.set(key, voice);
    void this.load(key, voice, layer.copy ?? 0);
    return voice;
  }

  // During a gesture, only touch the audio parameters of the dragged sound.
  adjust(layer: Layer, level = 1) {
    const voice = this.voices.get(layerKey(layer));
    if (!voice) return;
    const time = this.context.currentTime;
    const { pan, treble } = spatialPosition(layer);
    voice.pan.pan.setTargetAtTime(pan, time, 0.025);
    voice.tone.gain.setTargetAtTime(treble, time, 0.05);
    voice.level = (levels[layer.sound] * level * layer.volume) / 100;
    if (voice.source.buffer)
      voice.gain.gain.setTargetAtTime(
        voice.level,
        time,
        level < 1 ? 0.085 : 0.035,
      );
  }

  sync(
    layers: Layer[],
    preview: Sound | null,
    volume: number,
    playing: boolean,
    audition: Layer[] | null = null,
    browsing = false,
    position = { x: 50, y: 50 },
  ) {
    const time = this.context.currentTime;
    const keep = new Set(layers.map(layerKey));
    for (const key of this.offsets.keys())
      if (!keep.has(key)) this.offsets.delete(key);
    const active = audition ? [...audition] : playing ? [...layers] : [];
    const sample = preview
      ? {
          sound: preview,
          ...position,
          volume: 60,
          copy: nextCopy(layers, preview),
        }
      : null;
    if (sample) active.push(sample);
    clearTimeout(this.rest);
    if (active.length) this.resume();
    else if (!browsing && this.context.state !== "suspended") {
      // Wait for retiring voices to finish their fades before sleeping.
      this.rest = setTimeout(() => {
        void this.context.suspend().catch(() => {});
      }, 350);
    }
    this.master.gain.setTargetAtTime(volume / 100, time, 0.04);
    for (const [key, voice] of this.voices) {
      if (active.some((l) => layerKey(l) === key)) continue;
      voice.gain.gain.setTargetAtTime(0, time, 0.04);
      if (voice.source.buffer) {
        if (keep.has(key))
          this.offsets.set(
            key,
            (time - voice.started) %
              (voice.source.loopEnd - voice.source.loopStart),
          );
        voice.source.stop(time + 0.24);
      }
      this.voices.delete(key);
    }
    for (const layer of active) {
      if (!this.voices.has(layerKey(layer))) this.create(layer);
      this.adjust(layer, sample && layer !== sample ? 0.28 : 1);
    }
    this.releaseUnused();
  }

  close() {
    this.context.onstatechange = null;
    clearTimeout(this.rest);
    for (const clip of this.clips.values()) clip.request.abort();
    this.voices.clear();
    this.clips.clear();
    void this.context.close();
  }
}
