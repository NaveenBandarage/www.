import {
  createContext,
  useEffect,
  useRef,
  type CSSProperties,
  type RefObject,
} from "react";
import useReducedMotion from "../../lib/useReducedMotion";
import Signature, { signatureUnderlineDuration } from "../Signature";
import styles from "./intro.module.css";

interface SignatureIntroProps {
  onComplete: () => void;
  contentRef: RefObject<HTMLDivElement>;
}

export const IntroPendingContext = createContext(false);

const writeDuration = 2;
const writeAt = 0.15;
const introTiming = {
  "--intro-fade-delay": `${writeAt + writeDuration + signatureUnderlineDuration}s`,
} as CSSProperties;

export default function SignatureIntro({
  onComplete,
  contentRef,
}: SignatureIntroProps) {
  const reducedMotion = useReducedMotion();
  const skipRef = useRef<HTMLButtonElement>(null);
  const introRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) {
      onComplete();
      return;
    }

    // The CSS deadline starts at first paint, which may precede hydration.
    // Never acquire interaction locks for an intro that has already disappeared.
    const intro = introRef.current;
    if (!intro) return;
    const { visibility, display } = window.getComputedStyle(intro);
    if (visibility === "hidden" || display === "none") {
      onComplete();
      return;
    }

    const content = contentRef.current;
    const previousInert = content?.inert ?? false;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    if (content) content.inert = true;
    document.documentElement.style.overflow = "hidden";
    skipRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onComplete();
      if (event.key === "Tab") {
        event.preventDefault();
        skipRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      if (content) content.inert = previousInert;
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previousFocus?.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [onComplete, reducedMotion, contentRef]);

  return (
    <div
      ref={introRef}
      className={styles.intro}
      style={introTiming}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Naveen Bandarage’s website"
      onAnimationEnd={(event) => {
        // Individual pen strokes also fire animationend.
        if (event.target === event.currentTarget) onComplete();
      }}
    >
      <Signature duration={writeDuration} delay={writeAt} />

      <button
        ref={skipRef}
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 right-8 rounded-full px-3 py-2 text-xs text-neutral-500 outline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-neutral-500 sm:bottom-10 sm:right-10"
      >
        Skip intro
      </button>
    </div>
  );
}
