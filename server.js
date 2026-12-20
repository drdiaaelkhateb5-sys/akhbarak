 // كل مصدر ممكن يبقى له أكتر من رابط. السيرفر بيجرب الأول، ولو فشل بيجرب اللي بعده.
module.exports = [
  { id: "bbc",     name: "BBC عربي",      color: "#C8283A", feeds: ["https://feeds.bbci.co.uk/arabic/rss.xml"] },
  { id: "jazeera", name: "الجزيرة",        color: "#D4731F", feeds: ["https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdb1ffe5f9d"] },
  { id: "arabiya", name: "العربية",        color: "#1F8A58", feeds: ["https://www.alarabiya.net/feed/rss2/ar.xml", "https://www.alarabiya.net/feed/rss2/ar/arab-and-world.xml"] },
  { id: "youm7",   name: "اليوم السابع",   color: "#0B6E8A", feeds: ["https://www.youm7.com/rss/SectionRss?SectionID=65"] },
  { id: "masry",   name: "المصري اليوم",   color: "#A5670C", feeds: ["https://www.almasryalyoum.com/rss/rssfeeds", "https://www.almasryalyoum.com/rss/rssfeed", "http://www.almasryalyoum.com/rss/rssfeeds"] },
  { id: "shorouk", name: "الشروق",         color: "#6B4BB8", feeds: ["https://www.shorouknews.com/rss"] }
];
