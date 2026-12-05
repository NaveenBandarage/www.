const highlightName = "blog-read-along-word";
const wordDuration = 285;

export interface ReadAlongWord {
  startNode: Text;
  startOffset: number;
  endNode: Text;
  endOffset: number;
  duration: number;
}

export function readAlongSupported() {
  return (
    Boolean(window.CSS?.highlights) &&
    typeof Highlight === "function" &&
    typeof Intl.Segmenter === "function"
  );
}

export function getReadAlongWords(content: Element): ReadAlongWord[] {
  const segmenter = new Intl.Segmenter(document.documentElement.lang || "en", {
    granularity: "word",
  });
  const blocks = Array.from(
    content.querySelectorAll("h1, h2, h3, h4, p, li, blockquote"),
  ).filter((element) => !element.parentElement?.closest("li, blockquote"));
  const firstVisible =
    content.getBoundingClientRect().top < 0
      ? blocks.findIndex((block) => block.getBoundingClientRect().bottom > 0)
      : 0;

  return blocks.slice(Math.max(0, firstVisible)).flatMap((block) => {
    const text = block.textContent ?? "";
    const words = Array.from(segmenter.segment(text)).filter(
      (word) => word.isWordLike,
    );
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const spans: { node: Text; start: number; end: number }[] = [];
    let offset = 0;
    for (
      let node = walker.nextNode() as Text | null;
      node;
      node = walker.nextNode() as Text | null
    ) {
      if (!node.length) continue;
      spans.push({ node, start: offset, end: offset + node.length });
      offset += node.length;
    }

    return words.flatMap((word, index) => {
      const start = word.index;
      const end = start + word.segment.length;
      const first = spans.find((span) => span.end > start);
      const last = spans.find((span) => span.end >= end);
      if (!first || !last) return [];
      const next = words[index + 1];
      const sentenceBreak = /[.!?…]/.test(text.slice(end, next?.index));
      return [
        {
          startNode: first.node,
          startOffset: start - first.start,
          endNode: last.node,
          endOffset: end - last.start,
          duration: wordDuration + (!next ? 270 : sentenceBreak ? 140 : 0),
        },
      ];
    });
  });
}

export function clearReadAlongHighlight() {
  window.CSS?.highlights?.delete(highlightName);
}

export function highlightReadAlongWord(
  word: ReadAlongWord,
  bar: Element | null,
) {
  if (!word.startNode.isConnected || !word.endNode.isConnected) return false;

  const range = document.createRange();
  range.setStart(word.startNode, word.startOffset);
  range.setEnd(word.endNode, word.endOffset);
  CSS.highlights.set(highlightName, new Highlight(range));

  const bounds = range.getBoundingClientRect();
  const visibleBottom =
    (bar?.getBoundingClientRect().top ?? window.innerHeight) - 24;
  if (bounds.top < 32 || bounds.bottom > visibleBottom) {
    window.scrollBy({
      top: bounds.top - visibleBottom * 0.4,
      behavior: "instant",
    });
  }
  return true;
}
