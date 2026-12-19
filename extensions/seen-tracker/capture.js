// Only chapter pages. An open tab is a candidate, never proof it was read.
(() => {
  let locationKey = "",
    visibleSeconds = 0,
    sent = false;
  setInterval(() => {
    if (location.href !== locationKey) {
      locationKey = location.href;
      visibleSeconds = 0;
      sent = false;
    }
    if (
      document.hidden ||
      sent ||
      !/^\/(chapter|read)\//.test(location.pathname)
    )
      return;
    visibleSeconds += 2;
    if (visibleSeconds < 30) return;
    const fire = location.hostname === "mangafire.to";
    const title = fire
      ? document
          .querySelector(".manga-name, .info h1, .manga-info h1, h1")
          ?.textContent?.trim()
      : "";
    const genres = fire
      ? [...document.querySelectorAll('a[href*="/genre/"]')]
          .map((node) => node.textContent.trim())
          .filter(Boolean)
      : [];
    chrome.runtime
      .sendMessage({ type: "capture", title, genres })
      .then(() => {
        sent = true;
      })
      .catch(() => {});
  }, 2000);
})();
