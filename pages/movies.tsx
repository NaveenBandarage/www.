import type { GetServerSideProps } from "next";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { SEO } from "../components/SEO";
import Seen from "../components/Seen";
import { movies } from "../data/movies";
import { booksData } from "../data/books";
import posterUrls from "../data/moviePosters.json";
import {
  collectionEntries,
  dateInNewYork,
  seenDate,
  type SeenEntry,
} from "../lib/seen";

interface MoviesProps {
  today: string;
}

export const getServerSideProps: GetServerSideProps<MoviesProps> = async ({
  res,
}) => {
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300",
  );
  return { props: { today: dateInNewYork() } };
};

const localEntries = collectionEntries(movies, booksData, posterUrls);

export default function Movies({ today }: MoviesProps) {
  const router = useRouter();
  const date = seenDate(today, router.query.year, router.query.date);
  const [reading, setReading] = useState<SeenEntry[]>([]);
  const [feedUnavailable, setFeedUnavailable] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch("/api/reading", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Reading feed unavailable");
        const data = await response.json();
        setReading(data.entries);
        setFeedUnavailable(false);
      } catch {
        if (!controller.signal.aborted) setFeedUnavailable(true);
      }
    }
    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return (
    <>
      <SEO
        seo={{
          title: "Naveen Bandarage - Things I’ve seen",
          description: "Films, books and reading, a week at a time.",
          path: "/movies",
        }}
      />
      <Seen
        entries={[...localEntries, ...reading]}
        date={date}
        today={today}
        feedUnavailable={feedUnavailable}
        onDateChange={(value) => {
          void router.replace(
            {
              pathname: "/movies",
              query:
                value === today ? {} : { year: value.slice(0, 4), date: value },
            },
            undefined,
            { shallow: true, scroll: false },
          );
        }}
      />
    </>
  );
}
