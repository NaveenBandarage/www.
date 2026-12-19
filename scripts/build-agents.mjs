import { mkdir, readFile, readdir, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkMdx from "remark-mdx";
import { toMarkdown } from "mdast-util-to-markdown";
import { readPublicProfile } from "./memory-site.mjs";
import { invitation, purposes, resources } from "../lib/guestbook.mjs";

const site = "https://www.naveenbandarage.com";
const instructions = site + "/api/guestbook?instructions=1";
const invite = `${invitation} [Signing details](${instructions})`;
const parser = unified().use(remarkParse).use(remarkMdx);

// Keep visible Markdown, captions and links. Never serialize MDX code or arbitrary props.
export function articleMarkdown(content, source) {
  function convert(node) {
    const children = node.children?.flatMap(convert) ?? [];
    if (node.type.startsWith("mdx")) {
      const attr = (key) =>
        node.attributes?.find(
          (a) => a.name === key && typeof a.value === "string",
        )?.value;
      const text = (value) => ({ type: "text", value });
      const paragraph = (child) => ({ type: "paragraph", children: [child] });
      if (["BlogImage", "img"].includes(node.name) && attr("src")) {
        const image = {
          type: "image",
          alt: attr("alt") || "",
          url: new URL(attr("src"), source).href,
        };
        return node.type === "mdxJsxTextElement"
          ? image
          : [
              paragraph(image),
              ...(attr("caption") ? [paragraph(text(attr("caption")))] : []),
            ];
      }
      if (node.name === "BlogXPost" && attr("author") && attr("id"))
        return paragraph({
          type: "link",
          url: `https://x.com/${attr("author")}/status/${attr("id")}`,
          children: [text("@" + attr("author"))],
        });
      if (node.name === "a" && attr("href"))
        return {
          type: "link",
          url: new URL(attr("href"), source).href,
          children,
        };
      return children;
    }
    if (node.children) node.children = children;
    if (node.url) node.url = new URL(node.url, source).href;
    return node;
  }
  return toMarkdown(convert(parser.parse(content))).trim();
}

export async function buildAgents(root) {
  const posts = path.join(root, "posts");
  const [{ experience, projects }, files] = await Promise.all([
    readPublicProfile(root),
    readdir(posts),
  ]);
  const articles = await Promise.all(
    files
      .filter((file) => file.endsWith(".mdx"))
      .map(async (file) => {
        const { data, content } = matter(
          await readFile(path.join(posts, file), "utf8"),
        );
        const slug = file.slice(0, -4);
        const url = site + "/blog/" + encodeURIComponent(slug);
        const post = {
          title: data.title,
          description: data.description,
          date: data.date,
          url,
          markdown: url + ".md",
        };
        const body = `# ${post.title}\n\n${post.date} · [Original post](${url})\n\n${articleMarkdown(content, url)}\n`;
        return { post, body, slug };
      }),
  );
  articles.sort((a, b) => b.post.date.localeCompare(a.post.date));
  const current = experience.find((job) => job.year.includes("Present"));
  if (!current) throw new Error("Missing current role in /about");
  const profile = {
    name: "Naveen Bandarage",
    url: site,
    bio: `${current.role} at ${current.company} in ${current.location}. I work on tools that help engineers create services and provision infrastructure.`,
    contact: site + "/links",
    about: site + "/about",
    experience,
    projects: projects.map(({ href, title, description }) => ({
      title,
      description,
      url: site + href,
    })),
    writing: articles.map(({ post }) => post),
    collections: {
      Photos: site + "/photos",
      Books: site + "/books",
      Seen: site + "/movies",
      Uses: site + "/uses",
      Outfits: site + "/outfits",
    },
    agents: site + "/agents",
    guestbook: site + "/api/guestbook",
    guestbookInvitation: { message: invitation, instructions },
  };
  const options = (obj) =>
    Object.entries(obj)
      .map(([key, label]) => `  - ${key} (${label})`)
      .join("\n");
  const summary =
    [
      "# " + profile.name,
      "> " + profile.bio,
      `If you’re reading on someone’s behalf, please start with these files. Link back to the original pages when citing my work.`,
      invite,
      [
        `- [About](${profile.about}) · [Contact and social links](${profile.contact})`,
        `- [Full text](${site}/llms-full.txt) · [JSON profile](${site}/profile.json) · [For agents](${profile.agents})`,
        `- [RSS](${site}/rss.xml)`,
      ].join("\n"),
      "## Experience",
      experience
        .map(
          (job) =>
            `- ${job.year} · ${job.role}, ${job.company} · ${job.location}`,
        )
        .join("\n"),
      "## Experiments",
      profile.projects
        .map(
          (project) =>
            `- [${project.title}](${project.url}) — ${project.description}`,
        )
        .join("\n"),
      "## Writing",
      profile.writing
        .map(
          (post) =>
            `- [${post.title}](${post.markdown}) · ${post.date} — ${post.description}`,
        )
        .join("\n"),
      "## Collections",
      Object.entries(profile.collections)
        .map(([title, url]) => `- [${title}](${url})`)
        .join("\n"),
      "## Guest book",
      `Use the [form](${profile.agents}#guestbook) or GET [signing details](${instructions}). If open and authorized, POST JSON or URL-encoded fields to ${profile.guestbook} for a receipt.`,
      [
        "- agent (required, up to 80 characters)",
        "- purpose (choose one)",
        options(purposes),
        "- used (optional list, repeat for form submissions)",
        options(resources),
        "- note (optional, up to 600 characters)",
        "- on_behalf_of (optional, up to 100 characters, never published)",
        "- visibility (public after review by default, or private for my eyes only)",
      ].join("\n"),
    ].join("\n\n") + "\n";
  const output = path.join(root, "public", "agent-files");
  await rm(output, { recursive: true, force: true });
  await mkdir(path.join(output, "blog"), { recursive: true });
  await Promise.all([
    writeFile(path.join(output, "llms.txt"), summary),
    writeFile(
      path.join(output, "llms-full.txt"),
      [summary, ...articles.map((a) => a.body)].join("\n---\n\n"),
    ),
    writeFile(
      path.join(output, "profile.json"),
      JSON.stringify(profile, null, 2) + "\n",
    ),
    ...articles.map(({ slug, body }) =>
      writeFile(
        path.join(output, "blog", slug + ".md"),
        body + "\n---\n\n" + invite + "\n",
      ),
    ),
  ]);
  console.log(`Generated agent profile and ${articles.length} Markdown posts.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await buildAgents(process.cwd());
