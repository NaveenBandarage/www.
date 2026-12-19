import dynamic from "next/dynamic";
import { SEO } from "../components/SEO";

const ParksideFootball = dynamic(
  () => import("../components/ParksideFootball"),
  {
    ssr: false,
  },
);

export default function BackyardFootball() {
  return (
    <>
      <SEO
        seo={{
          title: "Backyard Football remake on DS — Naveen Bandarage",
          description:
            "Play Parkside Football, an original 5v5 and 11v11 browser game inspired by Backyard Football on Nintendo DS.",
          path: "/backyard-football",
        }}
      />
      <main className="fixed inset-0 bg-[#101d38]">
        <ParksideFootball />
      </main>
    </>
  );
}
