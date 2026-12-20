import "../styles/globals.css";
import "lenis/dist/lenis.css";
import type { AppProps } from "next/app";
import { useCallback, useEffect, useRef, useState } from "react";
import { LazyMotion, MotionConfig } from "framer-motion";
import { useRouter } from "next/router";
import PageTransition from "../components/PageTransition";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import SmoothScroll from "../components/SmoothScroll";
import SignatureIntro, {
  IntroPendingContext,
} from "../components/SignatureIntro";
import NowPlaying from "../components/NowPlaying";
import SiteUpdate from "../components/SiteUpdate";
import InteractionSounds from "../components/InteractionSounds";
import ThemeProvider from "../components/ThemeProvider";
import ThemeToggle from "../components/ThemeToggle";
import TextSelection from "../components/TextSelection";
import LinkPreview from "../components/LinkPreview";

const loadMotionFeatures = () =>
  import("../lib/motionFeatures").then((module) => module.default);

export default function MyApp({ Component, pageProps }: AppProps) {
  const router = useRouter();
  // Play only on a fresh homepage visit. Client-side navigation stays immediate.
  const [introFinished, setIntroFinished] = useState(
    () => router.pathname !== "/",
  );
  const contentRef = useRef<HTMLDivElement>(null);
  const completeIntro = useCallback(() => setIntroFinished(true), []);
  const showIntro = !introFinished && router.pathname === "/";
  const isGtaExperiment = router.pathname === "/gta-6";
  // Seen keeps its theme and listening controls inside About.
  const isSeen = router.pathname === "/movies";
  // Full-screen experiments own their top-right controls.
  const showThemeToggle =
    !isGtaExperiment &&
    !isSeen &&
    router.pathname !== "/memory" &&
    router.pathname !== "/gallery";

  useEffect(() => {
    router.events.on("routeChangeStart", completeIntro);
    return () => router.events.off("routeChangeStart", completeIntro);
  }, [router.events, completeIntro]);

  useEffect(() => {
    const send = (path: string) => {
      // Best-effort mirror to Blob-backed API. Keep it non-blocking.
      fetch("/api/analytics-ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "pageview", path }),
        keepalive: true,
      }).catch(() => {});
    };

    if (typeof window !== "undefined") {
      send(window.location.pathname);
    }

    const onRoute = (url: string) => {
      try {
        const next = new URL(
          url,
          typeof window !== "undefined"
            ? window.location.origin
            : "http://localhost",
        );
        send(next.pathname);
      } catch {
        // no-op
      }
    };

    router.events.on("routeChangeComplete", onRoute);
    return () => router.events.off("routeChangeComplete", onRoute);
  }, [router.events]);

  return (
    <ThemeProvider>
      <InteractionSounds>
        <MotionConfig reducedMotion="user">
          <LazyMotion features={loadMotionFeatures} strict>
            {showIntro ? (
              <SignatureIntro
                onComplete={completeIntro}
                contentRef={contentRef}
              />
            ) : null}
            <IntroPendingContext.Provider value={showIntro}>
              <div ref={contentRef} data-intro-pending={showIntro || undefined}>
                {!showIntro && router.pathname === "/" ? <SiteUpdate /> : null}
                {showThemeToggle ? (
                  <div className="fixed right-6 top-6 z-40 sm:right-8 sm:top-8">
                    <ThemeToggle />
                  </div>
                ) : null}
                {isGtaExperiment ||
                router.pathname === "/" ||
                router.pathname === "/memory" ||
                router.pathname === "/photos" ||
                router.pathname.startsWith("/photo/") ||
                router.pathname.startsWith("/photos/") ? (
                  <Component {...pageProps} />
                ) : (
                  <PageTransition key={router.asPath.split(/[?#]/, 1)[0]}>
                    <Component {...pageProps} />
                  </PageTransition>
                )}
                {!isGtaExperiment && !isSeen ? (
                  <div className="site-bottom-controls">
                    <div id="reading-bar-slot" className="empty:hidden" />
                    <NowPlaying />
                  </div>
                ) : null}
              </div>
            </IntroPendingContext.Provider>
            {!isGtaExperiment ? <LinkPreview /> : null}
          </LazyMotion>
        </MotionConfig>

        {!isGtaExperiment && <TextSelection />}
        {!isGtaExperiment ? <SmoothScroll /> : null}
        <Analytics />
        <SpeedInsights />
      </InteractionSounds>
    </ThemeProvider>
  );
}
