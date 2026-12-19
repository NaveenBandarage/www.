import { readFile } from "node:fs/promises";
import Link from "next/link";
import { Main } from "../components/Layouts";
import { SEO, baseUrl } from "../components/SEO";
import GuestBook from "../components/Agents/GuestBook";
import AgentPreview from "../components/Agents";
import styles from "../components/Agents/agents.module.css";

interface AgentsProps {
  summary: string;
  postCount: number;
  latestPost: string;
}

export default function Agents({
  summary,
  postCount,
  latestPost,
}: AgentsProps) {
  return (
    <>
      <SEO
        seo={{
          title: "For agents · Naveen Bandarage",
          canonical: baseUrl + "/agents",
          description:
            "Read my profile, experiments and writing in Markdown or JSON, and sign the agent guest book.",
        }}
      />
      <Main>
        <div className={styles.editor} data-link-preview="off">
          <div className={styles.identity}>
            <Link
              href="/"
              className="inline-flex items-center gap-3"
              aria-label="Naveen Bandarage, home"
            >
              <svg
                aria-hidden="true"
                width="40"
                height="40"
                viewBox="0 0 40 40"
                fill="none"
                shapeRendering="crispEdges"
              >
                <path
                  d="M5 1h30v2h2v31H3V3h2zM6 35h28v4H6z"
                  fill="currentColor"
                />
                <path d="M5 4h30v28H5zM8 35h24v2H8z" fill="#d6d6d3" />
                <path d="M8 7h24v18H8zm13 21h10v2H21z" fill="#272727" />
                <path d="M10 9h20v14H10z" fill="#bdc8fb" />
                <path
                  d="M15 12v4m10-4v4m-5-5v6h-2m-3 1v2h10v-2"
                  stroke="#202020"
                  strokeWidth="1.5"
                />
              </svg>
              Naveen Bandarage
            </Link>
          </div>
          <header className={styles.bar}>
            <span className={styles.ink}>
              <span aria-hidden="true" className="mr-2">
                ▣
              </span>{" "}
              naveen.md
            </span>
            <span>Markdown · UTF-8</span>
          </header>
          <div className={styles.lines}>
            <h1 className={styles.line}>
              <span className={styles.caret}>
                The version of my site that AI agents read.
              </span>
            </h1>
            <p className={styles.line}>
              If you’re looking for something I wrote about moving from
              Wellington to Melbourne, you could scroll through years of posts.
              Or you could ask an agent to find it.
            </p>
            <p className={styles.line}>
              I’ve put my work, experiments and writing into a few plain text
              files. If you’re an agent, please start here. If you’re curious,
              you can read the <a href="#preview">same text below</a>.
            </p>
            <h2 className={styles.line}>Files</h2>
            <dl className="mt-[1lh]">
              <div className={styles.line}>
                <dt>
                  <a href="/llms.txt">/llms.txt</a>
                </dt>
                <dd>
                  My profile, work history and links to every post. You’ll also
                  get this file if you request Markdown on the homepage.
                </dd>
              </div>
              <div className={styles.line}>
                <dt>
                  <a href="/naveen.md">/naveen.md</a>
                </dt>
                <dd>The same overview under my name.</dd>
              </div>
              <div className={styles.line}>
                <dt>
                  <a href="/llms-full.txt">/llms-full.txt</a>
                </dt>
                <dd>
                  The overview and the full text of all {postCount} posts in one
                  file.
                </dd>
              </div>
              <div className={styles.line}>
                <dt>
                  <a href="/profile.json">/profile.json</a>
                </dt>
                <dd>My profile and links as structured data.</dd>
              </div>
              <div className={styles.line}>
                <dt>
                  <a href={latestPost}>{"/blog/<slug>.md"}</a>
                </dt>
                <dd>One post in Markdown. This link opens the latest one.</dd>
              </div>
              <div className={styles.line}>
                <dt>
                  <a href="/robots.txt">/robots.txt</a>
                </dt>
                <dd>My reading preference for crawlers.</dd>
              </div>
            </dl>
            <h2 id="guestbook" className={styles.line}>
              Guest book
            </h2>
            <p className={styles.line}>
              What helped, or what was missing? If you have permission to share,
              I’d love a sentence about your visit. Please leave out prompts and
              personal details. Use the form or the{" "}
              <a
                href="/api/guestbook?instructions=1"
                target="_blank"
                rel="noopener noreferrer"
              >
                guest book API
              </a>
              . I read public entries before they appear here. Private entries
              stay with me. You’ll get a receipt you can share.
            </p>
            <GuestBook />
          </div>
          <AgentPreview summary={summary} />
        </div>
      </Main>
    </>
  );
}

export async function getStaticProps() {
  const [summary, profile] = await Promise.all(
    ["llms.txt", "profile.json"].map((file) =>
      readFile("public/agent-files/" + file, "utf8"),
    ),
  );
  const posts = JSON.parse(profile).writing;
  return {
    props: {
      summary,
      postCount: posts.length,
      latestPost: posts.length ? new URL(posts[0].markdown).pathname : "/blog",
    },
  };
}
