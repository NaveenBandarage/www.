import Link from "next/link";
import { useMemo, useState } from "react";
import formatDate from "../../lib/formatDate";
import { ClockIcon } from "../Icons";

export interface YearTabPost {
  slug: string;
  title: string;
  description?: string;
  date: string;
  readingTime?: string;
}

interface YearTabsProps {
  posts: YearTabPost[];
}

interface YearGroup {
  year: string;
  posts: YearTabPost[];
}

const getPostYear = (date: string) => {
  const yearMatch = date.match(/^(\d{4})/);
  return yearMatch?.[1] || "Unknown";
};

export default function YearTabs({ posts }: YearTabsProps) {
  const yearGroups = useMemo<YearGroup[]>(() => {
    const grouped = new Map<string, YearTabPost[]>();

    posts.forEach((post) => {
      const year = getPostYear(post.date);
      const existing = grouped.get(year);

      if (existing) {
        existing.push(post);
        return;
      }

      grouped.set(year, [post]);
    });

    return Array.from(grouped.entries()).map(([year, groupedPosts]) => ({
      year,
      posts: groupedPosts,
    }));
  }, [posts]);

  const [selectedYear, setSelectedYear] = useState<string>();
  const [animate, setAnimate] = useState(false);

  if (!yearGroups.length) {
    return <p className="time pt-4">No posts yet.</p>;
  }

  const activeIndex = Math.max(
    0,
    yearGroups.findIndex(({ year }) => year === selectedYear),
  );
  const activeYear = yearGroups[activeIndex];

  const navigate = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const count = yearGroups.length;
    const index = {
      ArrowRight: (activeIndex + 1) % count,
      ArrowLeft: (activeIndex + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    setAnimate(false);
    setSelectedYear(yearGroups[index].year);
    event.currentTarget.querySelectorAll("button")[index]?.focus();
  };

  const shouldRoundTopLeft = yearGroups.length === 1 || activeIndex !== 0;
  const shouldRoundTopRight =
    yearGroups.length === 1 || activeIndex !== yearGroups.length - 1;

  return (
    <div className="pt-4">
      <div
        role="tablist"
        aria-label="Year"
        onKeyDown={navigate}
        className="relative isolate flex w-full gap-2 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 -z-10 rounded-t-3xl bg-neutral-100 dark:bg-neutral-900 ${animate ? "motion-safe:transition-transform motion-safe:duration-[180ms] motion-safe:ease-[var(--ease-out)]" : ""}`}
          style={{
            width: `calc((100% + 0.5rem) / ${yearGroups.length} - 0.5rem)`,
            transform: `translateX(calc(${activeIndex} * (100% + 0.5rem)))`,
          }}
        >
          <span className="absolute bottom-0 -left-4 h-4 w-4 bg-neutral-100 before:absolute before:inset-0 before:rounded-br-full before:bg-gray-50 dark:bg-neutral-900 dark:before:bg-black" />
          <span className="absolute bottom-0 -right-4 h-4 w-4 bg-neutral-100 before:absolute before:inset-0 before:rounded-bl-full before:bg-gray-50 dark:bg-neutral-900 dark:before:bg-black" />
        </div>
        {yearGroups.map(({ year }, index) => (
          <button
            key={year}
            type="button"
            id={`year-tab-${year}`}
            role="tab"
            tabIndex={index === activeIndex ? 0 : -1}
            aria-controls="year-panel"
            aria-selected={index === activeIndex}
            onClick={(event) => {
              setAnimate(event.detail !== 0);
              setSelectedYear(year);
            }}
            className={`flex-1 rounded-t-3xl py-3 text-center text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-neutral-400 ${
              index === activeIndex
                ? "text-neutral-800 [font-variation-settings:'wght'_500] dark:text-white"
                : "text-neutral-500 dark:text-silver-dark"
            }`}
          >
            {year}
          </button>
        ))}
      </div>
      <div
        id="year-panel"
        role="tabpanel"
        aria-labelledby={`year-tab-${activeYear.year}`}
        className={`border border-neutral-500/10 bg-neutral-100 p-5 dark:border-neutral-900 dark:bg-neutral-900 sm:p-10 ${
          shouldRoundTopLeft ? "rounded-tl-3xl" : ""
        } ${shouldRoundTopRight ? "rounded-tr-3xl" : ""} rounded-b-3xl`}
      >
        <ul className="divide-y divide-neutral-500/10 dark:divide-neutral-800">
          {activeYear.posts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blog/${post.slug}`}
                data-preview-title={post.title}
                data-preview-description={post.description}
                data-preview-meta={[
                  formatDate(post.date, true),
                  post.readingTime,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                className="group flex items-start justify-between gap-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400 dark:focus-visible:outline-neutral-500"
              >
                <span className="min-w-0">
                  <span className="block text-neutral-800 transition-colors group-hover:text-neutral-500 dark:text-silver dark:group-hover:text-silver-dark">
                    {post.title}
                  </span>
                  {post.readingTime && (
                    <span className="time mt-1 inline-flex items-center gap-1">
                      <ClockIcon size={14} />
                      {post.readingTime}
                    </span>
                  )}
                </span>
                <time className="time whitespace-nowrap" dateTime={post.date}>
                  {formatDate(post.date, true)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
