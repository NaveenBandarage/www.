import { m, type HTMLMotionProps } from "framer-motion";
import { createPortal } from "react-dom";
import { useRef } from "react";
import usePlayerSwipe from "./usePlayerSwipe";
import deck from "./fluid.module.css";
import playback from "./playback.module.css";
import css from "./practice.module.css";
import {
  useCardExpansion,
  useCardFocus,
  type CardMotion,
} from "./useCardExpansion";

function matchGuide({
  panel: player,
  card,
  frame,
  move,
  reveal,
  match,
}: CardMotion) {
  const paper = player.querySelector(`.${css.paper}`);
  const display = player.querySelector(`.${css.display}`);
  match(paper, frame);
  const word = display.firstElementChild;
  const original = card.querySelector(`.${deck.type}`);
  if (card.dataset.word === player.dataset.word) {
    match(word, original);
    const title = player.querySelector("h2");
    const feature = card.querySelector(`.${deck.feature}, .${css.details}`);
    const rule = player.querySelector(`.${css.rule}`);
    const source = feature
      .querySelector("h1, [data-card-title]")
      .getBoundingClientRect();
    const destination = title.getBoundingClientRect();
    // Short landscape cards place the title beside the letters. Passing
    // through the letters would make it unreadable, so fade it in there.
    if (source.left > original.getBoundingClientRect().right) {
      reveal(title);
      reveal(rule);
    } else {
      const scale = source.height / destination.height;
      const transform = `translate3d(${source.left - destination.left}px,${source.top - destination.top}px,0) scale(${scale})`;
      move(title.parentElement, { transform }, { transform: "none" });
      const line = feature.getBoundingClientRect();
      const dest = rule.getBoundingClientRect();
      move(
        rule,
        {
          transform: `translate(${line.left - dest.left}px,${line.top - dest.top}px) scaleX(${line.width / dest.width})`,
        },
        { transform: "none" },
      );
    }
    const toggle = player.querySelector(`.${playback.toggle}`);
    const icon = toggle.querySelector("svg");
    const buttonRect = toggle.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    const shift =
      buttonRect.left +
      buttonRect.width / 2 -
      iconRect.left -
      iconRect.width / 2;
    const play = card.querySelector(`.${deck.play}, .${css.play}`);
    if (play.clientWidth) match(toggle, play);
    else reveal(toggle);
    // Carry the label with the icon so they maintain their gap mid-flight.
    const centered = { transform: `translateX(${shift}px)` };
    const aligned = { transform: "translateX(0px)" };
    reveal(icon, centered, aligned);
    reveal(
      toggle.querySelector("span"),
      { ...centered, opacity: 0 },
      { ...aligned, opacity: 1 },
    );
  } else {
    // If the listener changed practices, reveal the original card underneath.
    move(player, { opacity: 0 }, { opacity: 1 });
  }
  reveal(player.querySelector("nav"));
  const header = player.querySelector("header");
  if (frame === card) reveal(header);
  else move(header, { opacity: 0 }, { opacity: 1 });
  for (const element of player.querySelectorAll(
    `.${css.sessionInfo} span, .${css.favorite},
    .${playback.seek}, .${playback.mix}, .${playback.buttons} button:not(.${playback.toggle})`,
  ))
    reveal(element);
}

interface SurfaceProps extends HTMLMotionProps<"section"> {
  card: HTMLElement;
  covered: boolean;
  dismiss: () => void;
  switchPractice: (step: number) => void;
  "data-word": string;
}

export default function PlayerSurface({
  card,
  covered,
  dismiss,
  switchPractice,
  ...props
}: SurfaceProps) {
  const player = useRef<HTMLElement>(null);
  useCardFocus(player, card);
  const shade = useRef<HTMLDivElement>(null);
  const transition = useCardExpansion(player, card, matchGuide);
  const swipe = usePlayerSwipe(
    player,
    shade,
    transition,
    dismiss,
    switchPractice,
    covered,
    props["data-word"],
  );
  const surface = (
    <>
      <div className={css.playerShade} ref={shade} aria-hidden="true" />
      <div className={css.playerSurface}>
        <m.section
          {...props}
          {...swipe}
          tabIndex={-1}
          ref={player}
          className={css.practice}
        />
      </div>
    </>
  );
  // Keep the native dialog and its scroll position. The player sits above
  // the sheet, outside its clipping and drag transforms.
  const dialog = card.closest("dialog");
  return dialog ? createPortal(surface, dialog) : surface;
}
