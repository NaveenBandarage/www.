import type { ReadAlongWord } from "./readAlong";

interface TimingBlock {
  text: string;
  words: [index: number, start: number, end: number][];
}

export interface TimedWord extends ReadAlongWord {
  start: number;
  end: number;
  block: Element;
}

const blockSelector = "h1,h2,h3,h4,h5,h6,p,li,blockquote";
const wordPattern = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

function wordsIn(text: string) {
  return Array.from(text.matchAll(wordPattern));
}

function key(words: RegExpMatchArray[]) {
  return words.map(([word]) => word.toLowerCase().replace(/’/g, "'")).join(" ");
}

function readBlock(block: Element) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number; end: number }[] = [];
  let text = "";
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (node.parentElement?.closest(blockSelector) !== block) continue;
    if (node.parentElement.closest("figure,pre,[data-narration-ignore]")) continue;
    nodes.push({ node, start: text.length, end: text.length + node.length });
    text += node.data;
  }
  return { block, nodes, words: wordsIn(text) };
}

export function bindNarrationWords(timings: TimingBlock[], content: Element): TimedWord[] {
  const title = document.getElementById("blog-reading-title");
  const blocks = [...(title ? [title] : []), ...content.querySelectorAll(blockSelector)]
    .map(readBlock).filter((block) => block.words.length)
    .map((block) => ({ ...block, key: key(block.words) }));
  let nextBlock = 0;
  return timings.flatMap((timing) => {
    const expected = key(wordsIn(timing.text));
    const index = blocks.findIndex((entry, position) => position >= nextBlock && entry.key === expected);
    if (index < 0) return [];
    nextBlock = index + 1;
    const { block, nodes, words } = blocks[index];
    return timing.words.flatMap(([wordIndex, start, end]) => {
      const word = words[wordIndex];
      if (!word) return [];
      const left = word.index;
      const right = left + word[0].length;
      const first = nodes.find((item) => item.end > left);
      const last = nodes.find((item) => item.end >= right);
      return first && last ? [{ block, start, end, duration: end - start,
        startNode: first.node, startOffset: left - first.start,
        endNode: last.node, endOffset: right - last.start }] : [];
    });
  });
}

export function narrationWordAt(words: TimedWord[], time: number) {
  let left = 0;
  let right = words.length;
  while (left < right) {
    const middle = (left + right) >>> 1;
    if (words[middle].start <= time) left = middle + 1;
    else right = middle;
  }
  const word = words[left - 1];
  return word && time <= word.end ? word : undefined;
}
