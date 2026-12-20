 const express = require("express");
const Parser = require("rss-parser");
const path = require("path");
const SOURCES = require("./sources");

const TTL = 5 * 60 * 1000; // تحديث كل 5 دقايق
const parser = new Parser({
  timeout: 15000,
  headers: {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept": "application/rss+xml, application/xml, text/xml, */*;q=0.8",
    "Accept-Language": "ar,en;q=0.8"
  }
});
const cache = {};

function classify(items) {
  // عاجل: العنوان فيه كلمة "عاجل". مهم: أول 3 أخبار. الباقي عادي.
  let top = 0;
  return items.map((it) => {
    let kind = "n";
    if (/عاجل/.test(it.title)) kind = "b";
    else if (top < 3) { kind = "i"; top++; }
    return { ...it, kind };
  });
}

async function refresh(s) {
  const feeds = s.feeds || [s.feed];
  let lastErr = "";
  for (const url of feeds) {
    try {
      const feed = await parser.parseURL(url);
      const items = feed.items
        .map((it) => ({
          title: (it.title || "").trim(),
          link: it.link,
          time: it.isoDate || it.pubDate || new Date().toISOString()
        }))
        .filter((it) => it.title && it.link)
        .sort((a, b) => new Date(b.time) - new Date(a.time))
        .slice(0, 15);
      if (!items.length) throw new Error("الرابط فتح بس مفيش أخبار فيه");
      cache[s.id] = { items: classify(items), updated: Date.now(), error: false, msg: "ok" };
      return;
    } catch (e) {
      lastErr = url + " -> " + e.message;
      console.error(`[${s.id}] فشل:`, lastErr);
    }
  }
  cache[s.id] = {
    items: (cache[s.id] && cache[s.id].items) || [],
    updated: Date.now(), error: true, msg: lastErr
  };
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
  res.json(Object.fromEntries(SOURCES.map((s) => [
    s.id,
    cache[s.id] ? (cache[s.id].error ? "error: " + cache[s.id].msg : "ok") : "pending"
  ])))
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`شغال على http://localhost:${PORT}`));
