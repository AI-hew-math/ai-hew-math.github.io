import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const locales = {
  en: { title: "Selected News", link: "View all news" },
  ko: { title: "주요 소식", link: "전체 소식 보기" },
  zh: { title: "精选动态", link: "查看全部动态" },
  ja: { title: "主なニュース", link: "すべてのニュースを見る" },
  es: { title: "Noticias destacadas", link: "Ver todas las noticias" },
  fr: { title: "Actualités marquantes", link: "Voir toutes les actualités" },
};

const news = JSON.parse(readFileSync(join(root, "news.json"), "utf8"));
const ids = new Set();
for (const entry of news) {
  const date = new Date(entry.date);
  if (!/^[a-z][a-z0-9-]*$/.test(entry.id) || ids.has(entry.id)) {
    throw new Error("Invalid or duplicate news entry ID: " + entry.id);
  }
  if (!/^\d{4}(-\d{2}){0,2}$/.test(entry.date) || Number.isNaN(date.valueOf()) ||
      !date.toISOString().startsWith(entry.date)) {
    throw new Error("Invalid news date on " + entry.id);
  }
  for (const language of Object.keys(locales)) {
    if (typeof entry.text[language] !== "string" || !entry.text[language].trim()) {
      throw new Error("Missing " + language + " text on " + entry.id);
    }
  }
  ids.add(entry.id);
}
news.sort((first, second) => second.date.localeCompare(first.date));

const selected = news.filter(entry => entry.selected === true);
const years = new Map();
for (const entry of news) {
  const year = entry.date.slice(0, 4);
  if (!years.has(year)) years.set(year, []);
  years.get(year).push(entry);
}

function renderList(entries, language, formatter, indent) {
  const lines = [indent + '<ul class="dated" role="list">'];
  for (const entry of entries) {
    const label = entry.date.length > 4 ? formatter.format(new Date(entry.date)) : entry.date;
    lines.push(indent + '  <li id="' + entry.id + '"><time class="when" datetime="' +
      entry.date + '">' + label + '</time><p>' + entry.text[language] + '</p></li>');
  }
  lines.push(indent + "</ul>");
  return lines.join("\n");
}

function replaceRegion(file, region, render) {
  const html = readFileSync(file, "utf8");
  if (!region.test(html)) throw new Error("Missing news region in " + file);
  const updated = html.replace(region, (_matched, indent, openTag) => render(indent, openTag));
  if (updated !== html) writeFileSync(file, updated);
}

for (const [language, labels] of Object.entries(locales)) {
  const directory = language === "en" ? root : join(root, language);
  const formatter = new Intl.DateTimeFormat(language === "zh" ? "zh-Hans" : language, {
    year: "numeric", month: "short", timeZone: "UTC",
  });
  replaceRegion(join(directory, "index.html"),
    /^([ \t]*)(<section\b(?=[^>]*\bid="news")[^>]*>)[\s\S]*?<\/section>/m,
    (indent, openTag) => [
      indent + openTag,
      indent + '  <h2 id="news-title">' + labels.title + '</h2>',
      renderList(selected, language, formatter, indent + "  "),
      indent + '  <p class="news-archive-link"><a href="news.html">' + labels.link +
        ' <span aria-hidden="true">→</span></a></p>',
      indent + "</section>",
    ].join("\n"));
  replaceRegion(join(directory, "news.html"),
    /^([ \t]*)(<div\b(?=[^>]*\bid="news-archive")[^>]*>)[\s\S]*?<\/div>(?=\s*<\/div>\s*<\/main>)/m,
    (indent, openTag) => {
      const sections = [indent + openTag];
      for (const [year, entries] of years) {
        sections.push(
          indent + '  <section aria-labelledby="news-' + year + '">',
          indent + '    <h2 id="news-' + year + '">' + year + '</h2>',
          renderList(entries, language, formatter, indent + "    "),
          indent + "  </section>",
        );
      }
      return sections.concat(indent + "</div>").join("\n");
    });
}
