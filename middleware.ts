import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { agentName, wantsMarkdown } from "./lib/agent-request.mjs";
import { configured, countVisit } from "./lib/guestbook-store.mjs";

export const config = {
  runtime: "nodejs",
  matcher: [
    {
      source: "/",
      has: [
        {
          type: "header",
          key: "accept",
          value: ".*[mM][aA][rR][kK][dD][oO][wW][nN].*",
        },
      ],
    },
    {
      source: "/((?!api/|_next/|.*\\.(?!txt$|md$|json$|xml$)).*)",
      has: [
        {
          type: "header",
          key: "user-agent",
          value:
            ".*(?:[bB]ot|[cC]rawler|[sS]pider|ChatGPT|Claude|Perplexity|Google-|meta-external|MistralAI|curl/|Wget/|python-).*",
        },
      ],
    },
  ],
};

export function middleware(req: NextRequest, event: NextFetchEvent) {
  if (req.nextUrl.hostname === "closed.naveenbandarage.com")
    return NextResponse.next();
  const markdown =
    req.nextUrl.pathname === "/" &&
    wantsMarkdown(req.headers.get("accept") || "");
  if (
    configured &&
    req.method === "GET" &&
    !req.headers.has("x-nextjs-data") &&
    !req.headers.has("next-router-prefetch")
  ) {
    const name = agentName(req.headers.get("user-agent") || "");
    if (name)
      event.waitUntil(
        countVisit(name, req.nextUrl.pathname, markdown).catch(() =>
          console.warn("Guest book count unavailable"),
        ),
      );
  }
  if (markdown) {
    const target = req.nextUrl.clone();
    target.pathname = "/agent-files/llms.txt";
    return NextResponse.rewrite(target, {
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }
  return NextResponse.next();
}
