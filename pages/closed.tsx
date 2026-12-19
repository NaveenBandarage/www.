import Head from "next/head";
import { SEO } from "../components/SEO";
import MotionRoot from "../components/Closed/MotionRoot";
import Closed from "../components/Closed";

export default function ClosedPage() {
  return (
    <>
      <SEO
        icons={{
          favicon: "/closed/pebble-32.png",
          appleTouch: "/closed/pebble-180.png",
        }}
        seo={{
          title: "Closed — Meditation room",
          description:
            "Build a spatial soundscape, save a mix, or settle into a guided practice with Closed.",
          canonical: "https://closed.naveenbandarage.com/",
        }}
      />
      <Head>
        <meta name="theme-color" content="#000000" key="theme-color" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
          key="viewport"
        />
      </Head>
      <MotionRoot>
        <Closed />
      </MotionRoot>
    </>
  );
}
