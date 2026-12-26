// pages/blog/[slug].tsx
import { serialize } from "next-mdx-remote/serialize";
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import BlogLayout from "../../components/Blog/BlogLayout";
import {
  getNarrationText,
  narrationTextHash,
  readNarration,
} from "../../lib/blog-narration.mjs";
import calculateReadingTime from "../../lib/readingTime";

const BlogPost = ({ meta, source, readingTime, narration }) => {
  return (
    <BlogLayout
      meta={meta}
      source={source}
      readingTime={readingTime}
      narration={narration}
    />
  );
};

export default BlogPost;

const PostsDirectory = path.join(process.cwd(), "posts");

const getPostData = async (slug) => {
  const source = fs.readFileSync(
    path.join(PostsDirectory, `${slug}.mdx`),
    "utf8",
  );
  const { content, data } = matter(source);

  const [mdxSource, narration] = await Promise.all([
    serialize(content),
    readNarration(slug),
  ]);
  const narrationMatches = narration && narration.textHash === narrationTextHash(
    getNarrationText(data.title || slug, content),
  );
  const directory = `/blog/${encodeURIComponent(slug)}`;

  return {
    meta: data,
    source: mdxSource,
    readingTime: calculateReadingTime(content),
    narration: narrationMatches ? {
      src: `${directory}/${narration.file}`,
      timings: narration.timings ? `${directory}/${narration.timings}` : null,
    } : null,
  };
};

export async function getStaticPaths() {
  const posts = fs.readdirSync(PostsDirectory);

  const paths = posts.map((post) => ({
    params: { slug: post.replace(/\.mdx$/, "") },
  }));

  return { paths, fallback: false };
}

export async function getStaticProps({ params }) {
  const { meta, source, readingTime, narration } = await getPostData(
    params.slug,
  );

  return {
    props: {
      meta: { ...meta, path: `/blog/${encodeURIComponent(params.slug)}` },
      source,
      readingTime,
      narration,
    },
  };
}
