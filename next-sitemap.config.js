/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: "https://www.naveenbandarage.com",
  generateRobotsTxt: true,
  robotsTxtOptions: {
    transformRobotsTxt: async (_, robots) =>
      robots + "\n# For agents, please start at /llms.txt or /agents. Full posts are in /llms-full.txt and /blog/*.md.\n",
  },
};
