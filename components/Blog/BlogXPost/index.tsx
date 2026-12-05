import { useEffect, useRef } from "react";

interface BlogXPostProps {
  author: string;
  id: string;
}

interface XWidgets {
  createTweet(
    id: string,
    container: HTMLElement,
    options: { dnt: boolean },
  ): Promise<HTMLElement | undefined>;
}

interface XEmbedWindow extends Window {
  twttr?: { ready: (callback: (api: { widgets: XWidgets }) => void) => void };
}

let widgetsPromise: Promise<XWidgets> | undefined;

function loadWidgets() {
  widgetsPromise ??= new Promise<XWidgets>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://platform.twitter.com/widgets.js";
    script.async = true;
    script.onload = () => {
      const api = (window as XEmbedWindow).twttr;
      if (api) api.ready(({ widgets }) => resolve(widgets));
      else reject(new Error("X widgets are unavailable"));
    };
    script.onerror = () => reject(new Error("X widgets failed to load"));
    document.head.append(script);
  }).catch((error) => {
    widgetsPromise = undefined;
    throw error;
  });

  return widgetsPromise;
}

export default function BlogXPost({ author, id }: BlogXPostProps) {
  const embedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = embedRef.current;
    if (!container) return;
    let mounted = true;

    loadWidgets()
      .then((widgets) => {
        if (mounted) return widgets.createTweet(id, container, { dnt: true });
      })
      .catch(() => {
        // The link remains available if X cannot render the post.
      });

    return () => {
      mounted = false;
    };
  }, [id]);

  return (
    <figure>
      <div key={id} ref={embedRef} className="not-prose" />
      <figcaption>
        <a href={`https://x.com/${author}/status/${id}`}>
          View the original post on X
        </a>
      </figcaption>
    </figure>
  );
}
