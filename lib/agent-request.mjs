const agents = [
  [/ChatGPT-User/i, "ChatGPT"],
  [/OAI-SearchBot/i, "OpenAI search"],
  [/GPTBot/i, "GPTBot"],
  [/ClaudeBot/i, "ClaudeBot"],
  [/Claude-SearchBot/i, "Claude search"],
  [/Claude-(User|Agent|Web)/i, "Claude"],
  [/PerplexityBot/i, "Perplexity search"],
  [/Perplexity-User/i, "Perplexity"],
  [/Google-Agent|Google-GeminiNotebook/i, "Google agent"],
  [/Googlebot/i, "Google search"],
  [/bingbot/i, "Bing search"],
  [/Applebot/i, "Applebot"],
  [/Amazonbot/i, "Amazonbot"],
  [/meta-external(agent|fetcher)/i, "Meta"],
  [/CCBot/i, "Common Crawl"],
  [/Bytespider/i, "Bytespider"],
  [/DuckDuckBot|DuckAssistBot/i, "DuckDuckGo"],
  [/YouBot/i, "You.com"],
  [/MistralAI-User/i, "Mistral"],
  [/^(curl|Wget|python-requests|python-httpx)\//i, "Scripts and tools"],
  [/(?:bot|crawler|spider)\b/i, "Other crawlers"],
];

export function agentName(header) {
  return agents.find(([pattern]) => pattern.test(header))?.[1];
}

// Store fixed labels only. Never turn arbitrary paths or URL parameters into public data.
export function requestGroup(pathname, markdown = false) {
  const path = pathname.replace(/^\/agent-files\//, "/");
  if (path === "/") return markdown ? "Overview" : "Homepage";
  if (path === "/llms.txt" || path === "/naveen.md") return "Overview";
  if (path === "/llms-full.txt") return "Full archive";
  if (path === "/profile.json") return "Profile JSON";
  if (path === "/agents") return "For agents";
  if (path === "/robots.txt" || /^\/sitemap(-\d+)?\.xml$/.test(path))
    return "Robots and sitemaps";
  if (path === "/rss.xml") return "RSS feed";
  if (/^\/blog\/[^/]+\.md$/.test(path)) return "Markdown posts";
  if (path === "/blog" || path.startsWith("/blog/")) return "Blog pages";
  if (path === "/about" || path === "/links") return "About and contact";
  return "Other pages";
}

export function wantsMarkdown(accept) {
  let markdown = 0,
    html = 0;
  for (const range of accept.toLowerCase().split(",")) {
    const [type, ...params] = range.trim().split(/\s*;\s*/);
    const weight = Number(
      params.find((p) => p.startsWith("q="))?.slice(2) ?? 1,
    );
    if (type === "text/markdown") markdown = weight;
    if (type === "text/html") html = weight;
  }
  return markdown > html;
}
