const express = require("express");
const Parser = require("rss-parser");
const path = require("path");
const SOURCES = require("./sources");

const TTL = 5 * 60 * 1000; // تحديث كل 5 دقايق
const parser = new Parser({
  timeout: 10000,
  headers: { "User-Agent": "Mozilla/5.0 (compatible; AkhbarakBot/1.0)" }
});
const cache = {};

function classify(items) {
  // عاجل: العنوان فيه كلمة "عاجل". مهم: أول 3 أخبار في الـ feed. الباقي عادي.
  let top = 0;
  return items.map((it) => {
    let kind = "n";
    if (/عاجل/.test(it.title)) kind = "b";
    else if (top < 3) { kind = "i"; top++; }
    return { ...it, kind };
  });
}

async function refresh(s) {
  try {
    const feed = await parser.parseURL(s.feed);
    const items = feed.items
      .map((it) => ({
        title: (it.title || "").trim(),
        link: it.link,
        time: it.isoDate || it.pubDate || new Date().toISOString()
      }))
      .filter((it) => it.title && it.link)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 15);
    cache[s.id] = { items: classify(items), updated: Date.now(), error: false };
  } catch (e) {
    console.error(`[${s.id}] فشل السحب:`, e.message);
    cache[s.id] = { items: (cache[s.id] && cache[s.id].items) || [], updated: Date.now(), error: true };
  }
}

const ready = Promise.all(SOURCES.map(refresh));
setInterval(() => SOURCES.forEach(refresh), TTL);

const app = express();
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/sources", (req, res) =>
  res.json(SOURCES.map(({ id, name, color }) => ({ id, name, color })))
);

app.get("/api/news", async (req, res) => {
  await ready;
  const ids = String(req.query.sources || "").split(",").filter(Boolean);
  const out = {};
  for (const s of SOURCES) if (ids.includes(s.id)) out[s.id] = cache[s.id] || { items: [], error: true };
  res.json(out);
});

app.get("/api/health", (req, res) =>
  res.json(Object.fromEntries(SOURCES.map((s) => [s.id, cache[s.id] ? (cache[s.id].error ? "error" : "ok") : "pending"])))
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`شغال على http://localhost:${PORT}`));
