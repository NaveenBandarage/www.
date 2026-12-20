import { useEffect, useRef, useState } from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import styles from "./selection.module.css";

// Keep letters mounted as the selection grows backwards or scrolls.
const textIds = new WeakMap<Node, number>();
let nextTextId = 0;

// A range can include whole block elements. Measure only the selected text
// so a drag across paragraphs doesn't paint their padding or margins.
function measureSelection(range: Range, flash: boolean, drawHandles: boolean) {
  const letters: { key: string; box: DOMRect }[] = [];
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const fragment = document.createRange();
  const lines: DOMRect[] = [];
  let visited = 0;
  let node = root.nodeType === Node.TEXT_NODE ? root : walker.nextNode();
  while (node) {
    // Leave very large selections (including Select All) to the browser.
    if (++visited > 500 || lines.length > 100) return null;
    if (range.intersectsNode(node) && node.textContent?.trim()) {
      fragment.selectNodeContents(node);
      if (node === range.startContainer)
        fragment.setStart(node, range.startOffset);
      if (node === range.endContainer) fragment.setEnd(node, range.endOffset);
      if (drawHandles) {
        for (const rect of fragment.getClientRects()) {
          if (!rect.width || !rect.height) continue;
          const last = lines.at(-1);
          if (
            last &&
            Math.abs(rect.y - last.y) < 2 &&
            Math.abs(rect.left - last.right) < 6
          ) {
            last.width = rect.right - last.left;
          } else {
            lines.push(rect);
          }
        }
      }
      // Keep the letter effect out of the text DOM and bound layout work
      // even when someone selects the entire page.
      if (flash) {
        if (!textIds.has(node)) textIds.set(node, nextTextId++);
        const end = fragment.endOffset;
        for (
          let i = fragment.startOffset;
          i < end && letters.length < 120;
          i++
        ) {
          fragment.setStart(node, i);
          fragment.setEnd(node, i + 1);
          const box = fragment.getBoundingClientRect();
          if (box.width && box.height)
            letters.push({ key: `${textIds.get(node)}-${i}`, box });
        }
      }
    }
    node = walker.nextNode();
  }
  return lines.length || letters.length ? { lines, letters } : null;
}

export default function TextSelection() {
  const touch = useRef(false);
  const reducedMotion = useReducedMotion();
  const [geometry, setGeometry] =
    useState<ReturnType<typeof measureSelection>>(null);

  useEffect(() => {
    const finePointer = matchMedia("(pointer: fine)");
    const forcedColors = matchMedia("(forced-colors: active)");
    if (!CSS.supports("selector(:has(*))")) return;
    let frame = 0;

    function update() {
      frame = 0;
      const selection = window.getSelection();
      const range =
        selection?.rangeCount === 1 && !selection.isCollapsed
          ? selection.getRangeAt(0)
          : null;
      const root = range?.commonAncestorContainer;
      const element = root instanceof Element ? root : root?.parentElement;
      const drawHandles = finePointer.matches && !touch.current;
      const custom =
        !forcedColors.matches &&
        (drawHandles || !reducedMotion) &&
        range &&
        element?.closest("main") &&
        !element.closest("input, textarea, [contenteditable], pre, dialog");
      setGeometry(
        custom ? measureSelection(range, !reducedMotion, drawHandles) : null,
      );
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function pointer(event: PointerEvent) {
      touch.current = event.pointerType === "touch";
      schedule();
    }
    function reposition() {
      if (!window.getSelection()?.isCollapsed) schedule();
    }

    schedule();
    document.addEventListener("selectionchange", schedule);
    document.addEventListener("pointerdown", pointer, true);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    finePointer.addEventListener("change", schedule);
    forcedColors.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", schedule);
      document.removeEventListener("pointerdown", pointer, true);
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      finePointer.removeEventListener("change", schedule);
      forcedColors.removeEventListener("change", schedule);
    };
  }, [reducedMotion]);

  if (!geometry) return null;
  const { lines, letters } = geometry;
  const first = lines[0];
  const last = lines.at(-1);
  return (
    <div
      aria-hidden="true"
      data-custom-selection={lines.length ? "" : undefined}
      className={styles.overlay}
    >
      {lines.length > 0 && (
        <div className={styles.bands}>
          {lines.map(({ left, top, width, height }, index) => (
            <div key={index} style={{ left, top, width, height }} />
          ))}
        </div>
      )}
      {letters.map(({ key, box: { left, top, width, height } }, index) => (
        <div
          key={key}
          className={styles.letter}
          style={{
            left,
            top,
            width,
            height,
            backgroundColor: `hsl(${index * 17} 85% 60%)`,
          }}
        />
      ))}
      {first && last && (
        <>
          <div
            className={styles.handle}
            style={{ left: first.left, top: first.top, height: first.height }}
          />
          <div
            className={styles.handle}
            style={{ left: last.right, top: last.top, height: last.height }}
          />
        </>
      )}
    </div>
  );
}
