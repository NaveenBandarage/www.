// The recording shipped with Closed uses the same script as the editor.
export const example = [
  "Take a moment to settle in. Let your shoulders soften.",
  "Notice the weight of your body, resting here.",
  "Let the next breath come to you. There's nothing to change.",
  "Now listen to the sounds around you.",
  "Take a little of that stillness with you.",
].join("\n");

export const tones = { thinking: "Warm", serious: "Low", normal: "Natural" };
export type Tone = keyof typeof tones;
export const gaps = [2, 5, 10];
export const maxScript = 600;

export function prepareVoice(text: string, tone: Tone, gap: number) {
  if (
    typeof text !== "string" ||
    text.length > maxScript ||
    typeof tone !== "string" ||
    !Object.hasOwn(tones, tone) ||
    !gaps.includes(gap)
  )
    throw new Error("Choose a voice setting and enter up to 600 characters.");
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (
    !lines.length ||
    lines.length > 8 ||
    lines.some((line) => line.length > 150)
  )
    throw new Error("Use up to eight short lines, each up to 150 characters.");
  for (const line of lines) {
    const spoken = line.replace(/<p:(200|500|900)>/g, "");
    if (!/[a-z]/i.test(spoken) || /[<>]/.test(spoken))
      throw new Error(
        "Use English words on each line. Optional pauses are <p:200>, <p:500> and.",
      );
  }
  return { lines, tone, gap };
}
