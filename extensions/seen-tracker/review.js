const call = async (message) => {
  const data = await chrome.runtime.sendMessage(message);
  if (data.error) throw new Error(data.error);
  return data;
};
const status = document.querySelector("#status");
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};
document
  .querySelector("#settings")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await call({
        type: "configure",
        endpoint: document.querySelector("#endpoint").value,
        token: document.querySelector("#token").value,
      });
      status.textContent = "Settings saved.";
    } catch (error) {
      status.textContent = error.message;
    }
  });
async function render() {
  const data = await call({ type: "load" });
  document.querySelector("#endpoint").value = data.endpoint;
  document.querySelector("#token").value = data.token;
  const queue = document.querySelector("#queue");
  queue.replaceChildren();
  if (!data.queue.length) {
    queue.append(
      element(
        "p",
        "No chapters to review yet. Open a chapter on MangaDex or MangaFire.",
      ),
    );
    return;
  }
  for (const item of data.queue) {
    const card = element("article");
    card.append(element("h2", item.title || "MangaFire chapter"));
    const link = element(
      "a",
      `${item.source} · ${item.date}${item.chapter ? " · " + item.chapter : ""}`,
    );
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    card.append(link);
    let title, genres;
    if (item.source === "mangafire" && !item.publishedId) {
      card.append(
        element(
          "p",
          "Confirm the title and genres on the series page. Explicit content is excluded; uncertain entries should stay private.",
        ),
      );
      const titleLabel = element("label", "Series title");
      title = element("input");
      title.value = item.title;
      titleLabel.append(title);
      const genreLabel = element("label", "Genres (comma-separated)");
      genres = element("input");
      genres.value = item.genres.join(", ");
      genreLabel.append(genres);
      card.append(titleLabel, genreLabel);
    }
    if (item.error)
      card.append(
        element(
          "p",
          `${item.error}. Approved entries retry every five minutes.`,
        ),
      );
    if (item.publishedId) card.append(element("p", "Published on Seen."));
    const publish = element(
      "button",
      item.publishedId ? "Unpublish" : "Mark read & publish",
    );
    publish.addEventListener("click", async () => {
      publish.disabled = true;
      try {
        await call({
          type: item.publishedId ? "unpublish" : "publish",
          key: item.key,
          title: title?.value,
          genres: genres?.value,
        });
        await render();
      } catch (error) {
        status.textContent = error.message;
        publish.disabled = false;
      }
    });
    card.append(publish);
    if (!item.publishedId) {
      const discard = element("button", "Keep private");
      discard.addEventListener("click", async () => {
        try {
          await call({ type: "discard", key: item.key });
          await render();
        } catch (error) {
          status.textContent = error.message;
        }
      });
      card.append(discard);
    }
    queue.append(card);
  }
}
render().catch((error) => {
  status.textContent = error.message;
});
