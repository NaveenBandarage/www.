import Head from "next/head";
import { compactSky, skyLayers, skyURL } from "../components/Explore/skyAssets";
import dynamic from "next/dynamic";
import { SEO } from "../components/SEO";

const Explore = dynamic(() => import("../components/Explore"), {
  ssr: false,
  loading: ({ error, retry }) => (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-gradient-to-b from-[#65abe3] via-[#b4d8ef] to-[#ffefd7] font-bold text-[#293043]">
      {error ? (
        <button onClick={retry} className="underline">
          Couldn’t load Explore. Try again
        </button>
      ) : (
        <>
          <svg
            width="82"
            height="74"
            viewBox="0 0 82 74"
            aria-hidden="true"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinejoin="round"
          >
            <g transform="rotate(-11 41 37)">
              <circle cx="41" cy="40" r="28" fill="#c4682d" />
              <circle cx="41" cy="36" r="28" fill="#ffdd73" />
              <circle cx="41" cy="36" r="22" fill="#ffbe39" strokeWidth="1.5" />
              <path
                d="M28 24H36L41 32L46 24H54L45 39V49H37V39Z"
                fill="#fff3b9"
              />
              <path
                d="M19 27Q25 12 42 11"
                stroke="white"
                strokeLinecap="round"
                fill="none"
              />
            </g>
            <path
              d="M66 2Q67 12 77 13Q67 14 66 24Q65 14 55 13Q65 12 66 2ZM11 46Q12 53 19 54Q12 55 11 62Q10 55 3 54Q10 53 11 46Z"
              fill="#fff8ca"
              strokeWidth="1.7"
            />
          </svg>
          <span role="status">Loading New York…</span>
        </>
      )}
    </div>
  ),
});

export default function ExplorePage() {
  return (
    <>
      <Head>
        {skyLayers.flatMap((layer) =>
          [false, true].map((compact) => {
            const url = skyURL(layer, compact);
            return (
              <link
                key={url}
                rel="preload"
                as="image"
                href={url}
                crossOrigin="anonymous"
                media={
                  compact ? compactSky : "(width > 540px) and (height > 540px)"
                }
              />
            );
          }),
        )}
      </Head>
      <SEO
        seo={{
          title: "Explore NYC — Naveen Bandarage",
          description:
            "Explore a tiny New York City on foot. Meet the locals and collect subway tokens in six neighborhoods, from the East Village to Coney Island.",
          path: "/explore",
        }}
      />
      <main
        className="fixed inset-0 overflow-hidden bg-[#b4d8ef]"
        aria-label="Explore NYC"
      >
        <Explore />
      </main>
    </>
  );
}
