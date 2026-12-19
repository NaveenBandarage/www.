import Head from "next/head";
import { getImageProps, type ImageProps } from "next/image";
import { useCallback } from "react";
import variants from "../../lib/generated/image-variants.js";

type SiteImageProps = Omit<
  ImageProps,
  "loader" | "quality" | "placeholder" | "blurDataURL" | "overrideSrc"
>;

const imdbPoster =
  /^(https:\/\/m\.media-amazon\.com\/images\/M\/[^/?#]+)\._V1_\.jpg$/;
const posterWidths = [160, 240, 360, 540];

function getVariants(src: string, unoptimized?: boolean) {
  if (unoptimized) return;
  if (src.startsWith("/") && !src.startsWith("//")) {
    let url: URL;
    let pathname: string;
    try {
      url = new URL(src, "https://local.invalid");
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return;
    }
    const local = variants[pathname];
    if (!local?.widths.length) return;
    const sources = local.widths.map((width) => ({
      src: `/_images/${local.hash}-${width}.webp`,
      width,
    }));
    if (local.originalWidth) {
      sources.push({
        src: url.pathname + url.search + url.hash,
        width: local.originalWidth,
      });
    }
    return sources;
  }

  const match = src.match(imdbPoster);
  if (match) {
    return posterWidths.map((width) => ({
      src: `${match[1]}._V1_UX${width}_.jpg`,
      width,
    }));
  }
}

export default function SiteImage({
  priority,
  sizes,
  unoptimized,
  onError,
  ...image
}: SiteImageProps) {
  const {
    props: { src: originalSrc, fetchPriority, ...props },
  } = getImageProps({ ...image, priority, unoptimized: true });
  const sources = getVariants(originalSrc, unoptimized);
  const displayWidth = sizes ? 540 : Number(image.width) || 540;
  const source =
    sources?.find(({ width }) => width >= displayWidth) ?? sources?.at(-1);
  const src = source?.src ?? originalSrc;
  const srcSet = sources
    ?.map(({ src, width }) => `${src} ${width}w`)
    .join(", ");
  const imageSizes =
    srcSet && (sizes ?? (image.width ? `${image.width}px` : "100vw"));
  const retryEarlyError = useCallback(
    (element: HTMLImageElement | null) => {
      // A preload can fail before React attaches the error handler.
      if (element?.complete && element.naturalWidth === 0) element.src = src;
    },
    [src],
  );

  return (
    <>
      {priority && (
        <Head>
          <link
            key={srcSet ?? src}
            rel="preload"
            as="image"
            href={srcSet ? undefined : src}
            imageSrcSet={srcSet}
            imageSizes={imageSizes}
            crossOrigin={props.crossOrigin}
            referrerPolicy={props.referrerPolicy}
          />
        </Head>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- Responsive sources are generated during the build. */}
      <img
        {...props}
        {...{ fetchpriority: fetchPriority }}
        alt={props.alt}
        ref={srcSet || onError ? retryEarlyError : undefined}
        sizes={imageSizes}
        srcSet={srcSet}
        src={src}
        onError={(event) => {
          const element = event.currentTarget;
          if (element.hasAttribute("srcset")) {
            element.removeAttribute("srcset");
            element.src = originalSrc;
            return;
          }
          onError?.(event);
        }}
      />
    </>
  );
}
