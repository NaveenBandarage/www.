import type { ReactNode } from "react";
import PracticeSheet from "./PracticeSheet";
import FluidType from "./FluidType";
import Icon from "./Icon";
import type { Collection } from "./Today";
import css from "./practice.module.css";
import sheet from "./sheet.module.css";

interface LibrarySheetProps {
  origin?: HTMLElement;
  view: Collection | "Circular breath";
  close: () => void;
  back: () => void;
  children: ReactNode;
}

export default function LibrarySheet({
  view,
  origin,
  close,
  back,
  children,
}: LibrarySheetProps) {
  const main = view === "Library";
  const breathing = view === "Circular breath";
  return (
    <PracticeSheet
      origin={origin}
      label={breathing ? view : "Practice library"}
      close={close}
      view={view}
      back={main}
    >
      {view === "Timer" || breathing ? (
        children
      ) : (
        <div className={css.library} data-view={view}>
          <div className={sheet.header} data-handle="">
            {!main && (
              <button aria-label="Back to library" onClick={back}>
                <Icon name="back" />
              </button>
            )}
            <h2>{view}</h2>
            <button aria-label="Close library" onClick={close}>
              <Icon name="close" />
            </button>
          </div>
          <div className={css.libraryScroll} data-lenis-prevent="">
            {main && (
              <div className={css.playTitle}>
                <FluidType word="PLAY" />
              </div>
            )}
            <div className={css.libraryInner}>{children}</div>
          </div>
        </div>
      )}
    </PracticeSheet>
  );
}
