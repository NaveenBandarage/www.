import Head from "next/head";
import { DefaultSeo } from "next-seo";
import React from "react";
import { useTheme } from "../ThemeProvider";

export const baseUrl = "https://www.naveenbandarage.com";

export const defaultSEO = {
  title: "Naveen Bandarage",
  description:
    "Building, breaking, listening and constantly learning. This is my personal website.",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: baseUrl,
    site_name: "Naveen Bandarage",
    images: [
      {
        url: `${baseUrl}/site-icon.png`,
        alt: "Naveen Bandarage",
      },
    ],
  },
  twitter: {
    handle: "@naveenbandarage",
    site: "@naveenbandarage",
    cardType: "summary_large_image",
  },
};

export interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  path?: string;
  canonical?: string;
}

interface SEOComponentProps {
  seo?: SEOProps;
  icons?: { favicon: string; appleTouch: string };
}

export function SEO({ seo, icons }: SEOComponentProps) {
  const { theme } = useTheme();
  return (
    <>
      <DefaultSeo
        {...{ ...defaultSEO, ...seo }}
        openGraph={
          seo?.canonical
            ? { ...defaultSEO.openGraph, url: seo.canonical }
            : defaultSEO.openGraph
        }
      />
      <Head>
        <meta name="googlebot" content="index,follow" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href={icons?.appleTouch ?? "/apple-touch-icon.png"}
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href={icons?.favicon ?? "/favicon-32x32.png"}
        />
        {!icons && (
          <>
            <link
              rel="icon"
              type="image/png"
              sizes="16x16"
              href="/favicon-16x16.png"
            />
            <link rel="icon" href="/favicon.ico" sizes="any" />
          </>
        )}
        {seo.path ? (
          <link
            rel="canonical"
            href={`${baseUrl}${seo.path === "/" ? "" : seo.path}`}
          />
        ) : null}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "http://schema.org",
              "@type": "WebSite",
              name: defaultSEO.title,
              url: baseUrl,
              image: defaultSEO.openGraph.images[0].url,
              author: {
                "@context": "http://schema.org",
                "@type": "Person",
                name: defaultSEO.title,
                url: baseUrl,
                jobTitle: "Software Engineer",
                image: defaultSEO.openGraph.images[0].url,
                sameAs: [
                  "https://bsky.app/profile/naveenbandarage.com",
                  "https://twitter.com/naveenbandarage",
                  "https://www.linkedin.com/in/naveenbandarage",
                ],
              },
            }),
          }}
        />

        <meta name="author" content="Naveen Bandarage" />
        {theme ? (
          <meta
            name="theme-color"
            content={theme === "dark" ? "#000000" : "#f9fafb"}
          />
        ) : (
          <>
            <meta
              name="theme-color"
              content="#f9fafb"
              media="(prefers-color-scheme: light)"
            />
            <meta
              name="theme-color"
              content="#000000"
              media="(prefers-color-scheme: dark)"
            />
          </>
        )}
        <meta
          name="google-site-verification"
          content="xISZxUJo1e-8oVJhupfam7uFwrDyn6H2kzS_dfqv7f0"
        />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Naveen Bandarage's Blog RSS feed"
          href={`${baseUrl}/rss.xml`}
        />
      </Head>
    </>
  );
}
