import { useEffect, type RefObject } from "react";

// Only the visible player owns Space. Leave typing, focused controls and
// other dialogs (including the sound selector) to the browser.
export default function usePlaybackShortcut(
  root: RefObject<HTMLElement>,
  toggle: () => void,
) {
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      const player = root.current;
      if (
        !player ||
        event.code !== "Space" ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        player.closest("[inert]") ||
        !player.getClientRects().length
      )
        return;
      const dialog = player.closest("dialog");
      if (dialog ? !dialog.open : document.querySelector("dialog[open]"))
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          "button, a, input, textarea, select, [contenteditable], [role=slider]",
        )
      )
        return;
      event.preventDefault();
      if (!event.repeat) toggle();
    }
    document.addEventListener("keydown", handle);
    return () => document.removeEventListener("keydown", handle);
  }, [root, toggle]);
}
